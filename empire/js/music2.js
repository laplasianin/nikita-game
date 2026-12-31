// Музыка «Пробкового сбора»: треки для движка Sound из первой игры.
// Главная тема игры (девиз «Ти-хий час! Гром-кий вкус!»): ступени 5-6-3 | 5-6-2'. Она звучит в e_title, e_party и всей дороге вниз (e_down* и дальше до ворот, везде мажор), e_map, e_tower (намёк), b_twin (минор), e_film (титр, вдвое шире) и e_final.
// Нота: высота.длина в шестнадцатых, r — пауза, такты через «|». Партии в ov циклически раскладываются по тактам:
//   bass — R основа, 3 терция, 5 квинта, 7 септима, 8 октава, точка тянет ноту;
//   cnt  — второй самостоятельный голос (контрапункт): 1 3 5 7 — ступени аккорда, «=» тянет, точка — пауза;
//   drums — [основной, чётные такты, сбивка в конце четырёхтакта] (можно два или один).
const MUSIC2 = (() => {
  const names = [], NN = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'], PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const pc = q => PC[q[0]] + (q[1] === '#' ? 1 : q[1] === 'b' ? -1 : 0);
  // Подъём на q полутонов
  const upCh = (c, q) => q ? c.replace(/^[A-G][#b]?/, x => NN[(pc(x) + q) % 12]) : c;
  const upMel = (b, q) => q ? b.replace(/([A-G][#b]?)(\d)/g, (_, x, o) => { const p = pc(x) + q; return NN[p % 12] + (+o + Math.floor(p / 12)); }) : b;
  const P = (ch, mel, o) => ({ ch: ch.split(' '), mel: mel.split('|').map(s => s.trim()), o });
  const low = p => ({ ...p, mel: p.mel.map(b => b.replace(/([A-G][#b]?)(\d)/g, (_, n, o) => n + (o - 1))) }); // часть октавой ниже
  const at = (v, i) => Array.isArray(v) ? v[i % v.length] : v;
  // Контрапункт дописывается в такты готовыми событиями: движок играет все события такта, поэтому голосов может быть два
  const voice = (pat, c) => {
    const ev = [], root = 48 + pc(c), iv = { 1: 0, 3: c.endsWith('m') ? 3 : 4, 5: 7, 7: 10 };
    for (let k = 0; k < 16; k++) if (iv[pat[k]] !== undefined) { let l = 1, n = root + iv[pat[k]]; while (pat[k + l] === '=') l++; while (n < 57) n += 12; while (n > 69) n -= 12; ev.push({ t: k, n, l, ch: false, cnt: true }); }
    return ev;
  };
  // form — список [часть, подъём, поправки к аккомпанементу]
  const add = (name, bpm, base, form) => {
    const ch = [], mel = [], ov = [], cnt = [];
    for (const [p, q = 0, extra] of form) {
      if (p.ch.length !== p.mel.length) throw new Error(name + ': аккордов ' + p.ch.length + ', тактов ' + p.mel.length);
      const o = { ...base, ...p.o, ...extra };
      p.mel.forEach((m, i) => {
        const D = o.drums, last = i % 4 === 3 || i === p.mel.length - 1, c = upCh(p.ch[i], q);
        ch.push(c); mel.push(upMel(m, q)); cnt.push(o.cnt ? voice(at(o.cnt, i), c) : []);
        ov.push({ style: o.style, drums: [last ? D[D.length - 1] : i % 2 && D.length > 2 ? D[1] : D[0]], gtr: at(o.gtr, i), bass: at(o.bass, i), harm: o.harm, organ: o.organ, fill: last });
      });
    }
    const s = { bpm, style: base.style, drums: base.drums, ch: ch.join(' '), mel, ov };
    Sound.add(name, s); cnt.forEach((e, i) => s.bars[i].push(...e)); names.push(name);
  };

  { // Открытия глав: 5 тактов сценка, 2 намёк на босса, 2 девиз и название (openings.js нарезан ровно под 9 тактов; у o_cowork сценка 6 и всего 10)
    const T = ' | G5.3 A5.3 E6.6 r.4 | G5.3 A5.3 C6.10';
    add('o_market', 150, { style: 'oom', drums: ['K.h.S.h.K.h.S.h.', 'K.h.S.h.K.hhS.h.', 'K.h.S.h.K.S.SSS.'], bass: ['R...5...R...5...', 'R...5...R.3.5.8.'] }, [[P('C F G Em F Am G C C', 'G5.3 A5.3 E5.4 C5.2 E5.2 G5.2 | A5.2 C6.2 A5.2 F5.4 r.2 A5.2 C6.2 | B5.2 D6.2 B5.2 G5.4 r.2 B5.2 D6.2 | B5.2 E6.2 B5.2 G5.4 r.2 B5.2 E6.2 | C6.3 A5.3 F5.2 A5.2 C6.2 D6.2 E6.2 | E6.2 r.2 E6.2 r.2 C6.1 D6.1 C6.1 B5.1 A5.4 | D6.2 r.2 B5.2 r.2 G5.2 A5.2 B5.2 D6.2' + T)]]);
    add('o_office', 128, { style: 'none', harm: 1, drums: ['K.h.h.h.S.h.h.h.', 'K.h.h.hKS.h.h.hh', 'K.h.S.h...KS..S.'], bass: ['R...R.5...R.3.5.', 'R...R.5.8...5.3.'] }, [[P('Am F Dm Am Dm E7 G C C', 'E5.3 F5.3 C5.6 r.4 | A5.3 C6.3 F5.6 r.4 | D5.2 F5.2 A5.2 r.2 F5.2 r.2 D5.4 | A5.2 C6.2 E6.2 r.2 C6.2 r.2 A5.4 | F5.3 A5.3 D6.4 C6.2 A5.2 F5.2 | E5.2 r.2 E5.2 r.2 G#5.2 r.2 B5.4 | B5.2 D6.2 B5.2 r.2 G5.2 A5.2 B5.4' + T)]]);
    add('o_cowork', 138, { style: 'arp', harm: 1, drums: ['K.hhS.h.K.KhS.hh', 'K.hhS.hKK.K.S.hh', 'K.KhS.K.KKS.SSSS'], bass: ['R.RR8.R.R.RR5.7.', 'R.RR8.R.R..R3.5.'] }, [[P('Cm Ab Fm Eb Ab Fm G G C C', 'G5.1 G5.1 r.2 Ab5.3 Eb5.3 r.2 G5.2 C6.2 | Ab5.1 Ab5.1 r.2 C6.3 Ab5.3 r.2 C6.2 Eb6.2 | F5.1 F5.1 r.2 Ab5.3 C6.3 r.2 Ab5.2 F5.2 | G5.1 G5.1 r.2 Bb5.3 G5.3 r.2 Bb5.2 Eb6.2 | C6.1 C6.1 r.2 Eb6.3 C6.3 r.2 Ab5.2 C6.2 | F5.2 Ab5.2 C6.2 r.2 Ab5.2 C6.2 F6.4 | B5.1 r.1 B5.1 r.1 B5.1 r.1 B5.1 r.1 D6.4 G5.4 | D6.2 B5.2 D6.2 G6.4 r.2 F6.2 D6.2' + T)]]);
    add('o_murom', 132, { style: 'oom', harm: 1, drums: ['K...S...K.h.S...', 'K...S.h.K.h.S.h.', 'K.h.S.h.K.S.SSSS'], bass: ['R...5...R...5...', 'R.R.5.R.R.R.8.5.'] }, [[P('Am G Am F Dm E G C C', 'E5.3 F5.1 E5.4 A5.4 B5.4 | D6.4 B5.4 G5.6 r.2 | C6.3 B5.1 A5.4 E5.4 A5.4 | A5.3 C6.1 F6.4 E6.4 C6.4 | D6.4 C6.2 B5.2 A5.4 F5.4 | G#5.2 r.2 G#5.2 r.2 B5.4 E5.4 | B5.2 C6.2 D6.4 B5.2 A5.2 G5.4' + T)]]);
    add('o_bcn', 126, { style: 'power', harm: 1, gtr: ['X..X..X.x.xxX.X.'], drums: ['K.hSh.S.K.hSh.S.', 'K.hSh.S.K.hSh.Sh', 'K.hSh.S.K.S.S.SS'], bass: ['R..R..5.R..R..5.', 'R..R..5.R..5..3.'] }, [[P('Am G F Dm Am E G C C', 'A5.2 r.1 A5.1 C6.2 B5.2 A5.4 r.4 | B5.2 r.1 B5.1 D6.2 C6.2 B5.4 r.4 | A5.2 r.1 A5.1 C6.2 B5.2 A5.2 G5.2 F5.4 | D6.2 r.1 D6.1 F6.2 E6.2 D6.4 r.4 | C6.2 r.1 C6.1 E6.2 D6.2 C6.2 B5.2 A5.4 | G#5.1 A5.1 G#5.1 F5.1 E5.4 r.4 E5.4 | B5.2 D6.2 G6.4 F6.2 E6.2 D6.4' + T)]]);
    add('o_tower', 126, { style: 'power', organ: 1, gtr: ['X.....xxX.x.X...', 'X...x.xxX...X.x.'], drums: ['K..SS.SSK..SS...', 'K..SS.SSK.K.S.S.', 'K..SS.SSK.S.SSSS'], bass: ['R.....55R.3.5...', 'R.....558...5.3.'] }, [[P('Am F Dm Am F E7 G C C', 'E5.3 F5.3 C5.6 r.4 | E5.3 F5.3 A5.6 r.4 | D6.3 C6.3 A5.4 F5.2 D5.4 | E6.3 C6.3 A5.6 r.4 | F6.3 E6.3 C6.4 A5.2 C6.4 | E5.2 r.2 E5.2 r.2 G#5.2 B5.2 D6.4 | D6.2 D6.2 B5.2 D6.2 G6.4 F6.4' + T)]]);
  }
  // --- Уровни ---
  { // Гимн артели, до мажор: тема, припев с внезапным ля-бемолем, финал на тон выше
    const A = P('C G Am F C E7 Am G', `G5.3 A5.3 E5.6 r.2 C5.2 | G5.3 A5.3 D6.6 C6.2 B5.2 | C6.3 A5.3 E5.4 r.2 A5.2 G5.2 | F5.3 A5.3 C6.2 r.2 A5.2 G5.2 F5.2
      | G5.3 A5.3 E5.6 r.2 C5.2 | G#5.3 B5.3 E6.6 D6.2 B5.2 | C6.3 B5.3 A5.4 r.2 E5.2 A5.2 | G5.3 F5.1 D5.2 r.2 B4.2 D5.2 G5.4`);
    const B = P('F C Ab G', 'C6.2 C6.1 C6.1 r.2 A5.2 C6.3 D6.5 | E6.3 D6.3 C6.2 G5.6 r.2 | Eb6.2 Eb6.1 Eb6.1 r.2 C6.2 Eb6.3 Ab5.5 | D6.3 B5.3 G5.2 r.2 G5.2 A5.2 B5.2');
    const T = P('C G F C', 'G5.3 A5.3 E5.6 r.2 C5.2 | G5.3 A5.3 D6.6 E6.2 F6.2 | F6.2 E6.2 C6.2 A5.4 G5.2 A5.2 B5.2 | C6.3 G5.3 E5.2 C6.4 r.4');
    const loud = { style: 'power', gtr: ['X..X..X.x.x.X...', 'X..X..X...X.X.x.'], harm: 1, bass: ['R..R..5.8..8..5.', 'R..R..5.8.5.3.R.'], drums: ['K..KS.h.K.K.S.h.', 'K..KS.h.KhK.S.hh', 'K.h.S.K.K.S.SSSS'] };
    add('e_title', 132, { style: 'oom', drums: ['K.h.S.h.K.hhS.h.', 'K.h.S.h.K.K.S.h.', 'K.h.S.hhK.S.S.SS'], bass: ['R..R..5.R...5.3.', 'R..R..5.R..5..8.'] },
      [[A], [B, 0, { ...loud, cnt: ['....5=3=......1=', '..........5=3=1='] }], [T, 0, { bass: 'R..R..5.8..5..3.', cnt: ['............5.3.', '................'] }], [B, 2, loud], [T, 2, loud]]);
  }
  { // Карта: та же тема пружинящим походным шагом, фа мажор
    const A = P('F C Dm Bb F C Bb A7', `C5.3 D5.1 r.2 A4.2 r.2 F4.2 A4.4 | C5.3 D5.1 r.2 G5.2 r.2 E5.2 C5.4 | F5.3 E5.1 D5.2 A4.4 r.2 D5.2 E5.2 | F5.2 r.2 D5.3 F5.3 Bb4.4 r.2
      | C5.3 D5.1 r.2 A4.2 r.2 C5.2 F5.4 | E5.3 D5.1 r.2 G5.4 C5.2 E5.2 G5.2 | F5.3 D5.3 Bb4.2 r.2 D5.2 F5.4 | E5.3 C#5.3 A4.4 r.2 C#5.2 E5.2`);
    const B = P('Dm G Bb C F Db C F', `F5.2 A5.4 F5.2 r.2 E5.2 D5.4 | G5.2 B5.4 G5.2 r.2 D5.2 B4.4 | Bb5.3 A5.1 G5.2 F5.4 r.2 D5.2 F5.2 | G5.3 E5.3 C5.2 r.2 C5.2 D5.2 E5.2
      | C6.3 D6.1 r.2 A5.2 r.2 F5.2 A5.4 | Ab5.3 Bb5.1 r.2 F5.2 r.2 Db5.2 F5.4 | E5.2 G5.4 E5.2 r.2 D5.2 C5.4 | F5.3 C5.3 A4.2 F5.4 r.4`);
    add('e_map', 116, { style: 'oom', drums: ['K...h..hS...h...', 'K...h..hS..hh.h.', 'K...h.K.S.h.S.SS'], bass: ['R...5...R...5.3.', 'R...5...8...5...'], cnt: ['......1=....5.3.', '................'] },
      [[A], [B, 0, { cnt: null, harm: 1, drums: ['K..hS.h.K..hS.h.', 'K..hS.h.K.K.S.h.', 'K..hS.h.K.S.S.SS'], bass: ['R..R5...R..R5.3.', 'R..R5...8...5.3.'] }]]);
  }
  { // Гараж: блюзовый рифф с тритоном, ми минор
    const A = P('Em Em Em G Am Am Em B7', `E5.1 E5.1 r.2 Bb5.3 A5.3 G5.2 r.2 E5.2 | r.2 B4.2 D5.2 E5.4 D5.1 B4.1 r.4 | E5.1 E5.1 r.2 Bb5.3 A5.3 G5.2 r.2 E5.2 | r.2 B5.2 A5.2 G5.4 D5.2 E5.4
      | A5.1 A5.1 r.2 Eb6.3 D6.3 C6.2 r.2 A5.2 | r.2 E5.2 G5.2 A5.4 G5.1 E5.1 r.4 | E5.1 E5.1 r.2 Bb5.3 A5.3 G5.2 r.2 E5.2 | r.2 F#5.2 A5.2 B5.4 A5.2 D#5.4`);
    const C = P('G D C A G D F B7', `D6.3 B5.3 D6.2 r.2 E6.2 D6.4 | A5.3 F#5.3 A5.2 r.2 B5.2 A5.4 | E6.3 C6.3 E6.2 r.2 G6.2 E6.4 | C#6.2 E6.2 r.2 C#6.4 A5.2 G5.4
      | D6.3 B5.3 D6.2 r.2 E6.2 G6.4 | F#6.3 E6.3 D6.2 r.2 A5.2 D6.4 | C6.2 A5.2 r.2 F5.4 A5.2 C6.4 | B5.1 B5.1 r.2 B5.1 B5.1 r.2 D#6.4 F#6.4`, { harm: 1, gtr: ['X..X..X...X.X.x.', 'X..X..X.x.X.X...'], bass: ['R..R..5.R.R.5.3.', 'R..R..5.8..8..5.'], drums: ['K.h.S.hKK.K.S.h.', 'K.h.S.hKK.KhS.h.', 'K.K.S.K.S.S.SSSS'] });
    const S = P('Em Em C B7 Em G Am B7', `r.8 B5.2 D6.2 E6.4 | r.4 E6.1 D6.1 B5.2 r.2 G5.2 A5.1 Bb5.1 B5.2 | r.8 C6.2 E6.2 G6.4 | r.4 F#6.1 E6.1 D#6.2 r.2 B5.2 A5.1 G5.1 F#5.2
      | E6.1 D6.1 B5.2 E6.1 D6.1 B5.2 G5.2 B5.2 D6.4 | G6.3 F#6.1 D6.4 B5.2 D6.2 G5.4 | C6.1 B5.1 A5.2 C6.1 B5.1 A5.2 E6.4 C6.4 | D#6.3 F#6.3 B5.2 r.4 B4.2 D#5.2`, { gtr: ['X.xxX.x.........', 'X.xx........X.x.'], bass: ['R.RR7.8.....5.7.', 'R.RR7.8.R.RR3.5.'], cnt: ['1.1.7=5=........', '1.1=............'] });
    add('e_garage', 142, { style: 'power', gtr: ['X.x...X..X..x.x.', 'X...x.X.X...X.x.'], drums: ['K...S..KK.K.S...', 'K..KS..K..K.S.h.', 'K..KS.K.K.S.S.SS'], bass: ['R.R...5..7..R.R.', 'R.....7.8...7.5.'] }, [[low(A)], [C], [S], [A], [C, 2]]);
  }
  { // Рынок: балаганная полька, соль мажор, туба спорит с флейтой
    const A = P('G G D7 G G E7 Am D7', `G5.2 F#5.1 G5.1 A5.2 G5.2 D5.2 r.2 B4.2 D5.2 | G5.2 F#5.1 G5.1 B5.2 G5.2 D6.2 r.4 D6.2 | C6.2 B5.1 C6.1 A5.2 F#5.2 D5.2 r.2 F#5.2 A5.2 | B5.2 r.2 A5.1 Bb5.1 B5.2 G5.2 r.1 B5.3 D5.2
      | G5.2 F#5.1 G5.1 A5.2 G5.2 D5.2 r.2 B4.2 D5.2 | G#5.2 A5.1 G#5.1 B5.2 G#5.2 E6.2 r.4 E6.2 | E6.2 D6.1 C6.1 B5.2 C6.2 A5.2 r.2 E5.2 A5.2 | F#5.2 r.2 A5.2 r.2 C6.1 B5.1 A5.2 D5.4`);
    const B = P('Em B7 Em C Am Eb D7 G', `E6.3 D#6.1 E6.2 B5.2 r.2 G5.2 B5.4 | F#6.3 E6.1 D#6.2 B5.2 r.2 F#5.2 A5.4 | G6.3 F#6.3 E6.2 r.2 B5.3 G5.1 E6.2 | E6.1 D6.1 C6.2 r.2 G5.2 C6.2 r.2 E6.4
      | C6.3 B5.3 A5.2 r.2 E5.2 C6.4 | Bb5.3 G5.1 Eb5.2 G5.2 r.2 Bb5.2 Eb6.4 | D6.2 r.1 D6.1 D6.2 r.1 D6.1 C6.2 A5.2 F#5.2 D5.2 | G5.2 r.2 B5.2 r.2 G6.2 r.2 G5.4`, { harm: 1, bass: ['R...5...R.3.5...', 'R...5...8.5.3...'] });
    const C = P('C F D7 G C A7 D7 D7', `C5.4 G4.4 r.2 E6.1 E6.1 G6.2 r.2 | F5.4 C5.4 r.2 A5.1 A5.1 C6.2 r.2 | F#5.4 D5.4 r.2 A5.1 A5.1 D6.2 r.2 | B5.1 A5.1 G5.2 F5.1 E5.1 D5.2 B4.2 r.2 G5.4
      | C5.4 G4.4 r.2 G6.1 G6.1 E6.2 r.2 | C#5.4 A4.4 r.2 E6.1 E6.1 C#6.2 r.2 | D5.2 F#5.2 A5.2 C6.2 r.2 A5.2 F#6.4 | F#6.1 E6.1 D6.2 C6.2 A5.2 F#5.2 r.2 D5.4`, { drums: ['K...S...K...h.h.', 'K...S...K.hhS.h.', 'K.h.S.h.SSS.S.S.'], bass: ['R.......5...R...', 'R...3...5.......'] });
    const D = P('G C D7 G Em A7 D7 D7', `G4.2 B4.1 D5.1 G4.2 r.2 G6.1 F#6.1 D6.2 B5.2 r.2 | G4.2 C5.1 E5.1 G4.2 r.2 E6.1 D6.1 C6.2 G5.2 r.2 | F#4.2 A4.1 D5.1 F#4.2 r.2 C6.1 B5.1 A5.2 F#5.2 r.2 | B4.1 r.1 D5.1 r.1 G5.2 r.2 B5.1 B5.1 r.2 D6.4
      | E5.2 G5.1 B5.1 E5.2 r.2 B5.1 A5.1 G5.2 E5.2 r.2 | E5.2 A5.1 C#6.1 E5.2 r.2 G6.1 E6.1 C#6.2 A5.2 r.2 | A5.1 A5.1 r.2 C6.1 C6.1 r.2 F#6.2 D6.2 A5.2 C6.2 | D6.2 r.2 D6.2 r.2 F#6.1 E6.1 D6.2 r.4`, { style: 'drive', drums: ['K.h.S.h.K.K.S.h.', 'K.h.S.hhK.K.S.h.', 'K.K.S.K.S.S.SSSS'], bass: ['R.R.5.R.8.5.3.5.', 'R.R.5.R.8.8.5.3.'] }); // торг: снизу «сколько?», сверху «даром!»
    add('e_market', 156, { style: 'oom', drums: ['K.h.S.h.K.h.S.h.', 'K.h.S.h.K.hhS.h.', 'K.h.S.h.K.S.SSS.'], bass: ['R...5...R...5...', 'R...5...R.3.5.8.'] }, [[A], [B], [C], [D], [A, 0, { harm: 1, cnt: ['....5.5.....3.3.', '..........5=3=1.'] }]]);
  }
  { // Коворкинг: стук клавиш шестнадцатыми, «Enter» на паузах, ре дорийский
    const A = P('Dm Dm F G Dm Bb C A7', `D5.1 D5.1 F5.1 A5.1 r.1 A5.1 G5.2 F5.1 E5.1 D5.2 r.4 | D5.1 D5.1 F5.1 A5.1 r.1 C6.1 B5.2 A5.1 G5.1 A5.2 r.4 | C5.1 C5.1 F5.1 A5.1 r.1 A5.1 C6.2 A5.1 G5.1 F5.2 r.4 | B4.1 D5.1 G5.1 B5.1 r.2 D6.2 B5.1 G5.1 D5.2 r.2 D6.2
      | D6.1 D6.1 C6.1 A5.1 r.1 A5.1 F5.2 G5.1 A5.1 D5.2 r.4 | D6.1 D6.1 Bb5.1 F5.1 r.1 F5.1 Bb5.2 C6.1 D6.1 F6.2 r.4 | E6.1 E6.1 C6.1 G5.1 r.1 G5.1 C6.2 D6.1 E6.1 G6.2 r.4 | C#5.1 E5.1 G5.1 A5.1 r.2 C#6.2 E6.2 r.2 A5.4`);
    const B = P('Bb C Dm F Bb Eb C A7', `D6.6 C6.2 r.2 Bb5.2 F5.4 | E6.6 D6.2 r.2 C6.2 G5.4 | F6.3 E6.3 D6.4 r.2 A5.2 D6.2 | C6.3 A5.3 F5.4 r.2 G5.2 A5.2
      | Bb5.6 D6.2 r.2 F6.2 D6.4 | Bb5.6 Eb6.2 r.2 G6.2 Eb6.4 | E6.1 E6.1 r.2 E6.1 E6.1 r.2 G6.4 E6.2 C6.2 | C#6.1 C#6.1 r.2 C#6.1 C#6.1 r.2 E6.3 C#6.3 A5.2`, { style: 'drive', drums: ['K.hhS.h.K.KhS.h.', 'K.hhS.hKK.K.S.hh', 'K.hhS.h.K.S.SSSS'], bass: ['R.RR8.R.R.RR5.8.', 'R.RR8.R.8.5.3.R.'], cnt: ['..1.3.5.3.......', '..1.3.5.......53'] });
    add('e_cowork', 128, { style: 'none', drums: ['K.hhh.h.S.hhh.h.', 'K.hhh.hKS.hhh.h.', 'K.hhS.hhK.hhS.SS'], bass: ['R.R...R.R...5.7.', 'R.R...R.R..R3.5.'] }, [[A], [B], [low(A), 0, { style: 'arp', harm: 1, drums: ['K.hhS.h.K.KhS.hh', 'K.hhS.hKK.K.S.hh', 'K.KhS.K.KKS.SSSS'], bass: ['R.RR8.R.R.RR5.7.', 'R.RR8.R.R..R3.5.'] }], [B, 2]]);
  }
  { // Офис: крадётся, вздрагивает, срывается на бег; до минор
    const A = P('Cm Cm Ab G Fm Cm Db G', `C5.1 r.1 Eb5.1 r.3 D5.1 C5.1 r.2 G4.2 r.4 | C5.1 r.1 Eb5.1 r.3 F#5.1 G5.1 r.6 C6.2 | C5.1 r.1 Eb5.1 r.3 D5.1 C5.1 r.2 Ab4.2 r.4 | B4.1 r.1 D5.1 r.1 F5.2 r.4 G6.1 G6.1 r.4
      | F5.1 r.1 Ab5.1 r.3 G5.1 F5.1 r.2 C5.2 r.4 | Eb5.1 r.1 G5.1 r.3 F#5.1 G5.1 r.2 Eb5.2 r.4 | F5.3 Ab5.3 Db6.2 r.2 C6.1 Db6.1 Ab5.4 | B5.1 r.3 G5.1 r.3 D5.1 r.1 F5.1 r.1 G5.1 G5.1 r.2`);
    const B = P('Cm Fm Bb Eb Ab D7 G G', `G5.2 Eb5.2 r.2 G5.1 Ab5.1 G5.2 Eb5.2 C5.4 | Ab5.2 F5.2 r.2 Ab5.1 Bb5.1 C6.2 Ab5.2 F5.4 | D6.2 Bb5.2 r.2 D6.1 Eb6.1 D6.2 Bb5.2 F5.4 | G5.3 Bb5.3 Eb6.4 r.2 D6.2 Eb6.2
      | Eb6.2 C6.2 r.2 Eb6.1 F6.1 Eb6.2 C6.2 Ab5.4 | F#5.2 A5.2 r.2 C6.2 D6.2 C6.2 A5.4 | B5.1 B5.1 r.2 D6.1 D6.1 r.2 F6.4 D6.2 B5.2 | G6.2 r.6 G5.1 F#5.1 F5.1 E5.1 Eb5.1 D5.1 r.2`, { style: 'drive', harm: 1, drums: ['K.h.S.hhK.h.S.h.', 'K.h.S.hhK.K.S.h.', 'K.K.S...h.h.h.S.'], bass: ['R.R.5.R.R.R.3.5.', 'R.R.5.R.8.5.3.R.'] });
    add('e_office', 122, { style: 'none', drums: ['K.......h.....h.', 'K.....h.h...h...', 'K...h.....KS....'], bass: ['R.....5...R.....', 'R.....5...3.5...'] }, [[A], [B], [A, 0, { drums: ['K.h.h.h.S.h.h.h.', 'K.h.h.hKS.h.h.hh', 'K.h.S.h...KS..S.'], bass: ['R...R.5...R.3.5.', 'R...R.5.8...5.3.'], cnt: ['........5.3.1...', '..........3.5.3.'] }]]);
  }
  { // Город: синтвейв, ля минор, бас октавами; припев внезапно светлеет в ля мажор
    const A = P('Am F C G Am F Dm E7', `E5.2 A5.1 C6.3 B5.2 A5.4 r.2 E5.2 | F5.2 A5.1 C6.3 A5.2 F5.4 r.4 | G5.2 C6.1 E6.3 D6.2 C6.4 r.2 G5.2 | B5.2 D6.1 B5.3 G5.2 D5.4 r.4
      | E5.2 A5.1 C6.3 B5.2 A5.2 r.2 C6.2 E6.2 | F6.4 E6.2 C6.2 A5.4 r.2 C6.2 | D6.3 C6.1 A5.2 F5.2 r.2 A5.1 C6.1 D6.4 | B5.2 r.1 B5.1 G#5.2 E5.4 r.2 D6.2 B5.2`, { cnt: ['................', '............3.5.'] });
    const B = P('F G Em Am F G A E7', `C6.2 A5.2 C6.2 F6.4 E6.2 C6.4 | D6.2 B5.2 D6.2 G6.4 F6.2 D6.4 | E6.3 D6.3 B5.4 r.2 G5.2 B5.2 | C6.3 B5.1 A5.4 r.2 E5.2 A5.4
      | C6.2 A5.2 C6.2 F6.4 E6.2 F6.4 | G6.3 F6.3 D6.2 B5.4 r.4 | A5.3 C#6.3 E6.6 F#6.2 E6.2 | B5.2 G#5.2 r.2 E5.2 B5.2 D6.2 r.4`, { harm: 1, drums: ['K..hS.hKK.h.S.h.', 'K..hS.hKK.hhS.h.', 'K..hS.K.S.S.SSSS'], bass: ['R.8RR.8RR.8RR.8.', 'R.8RR.8RR.8R5.3.'] });
    const C = P('Dm Am Bb E7', 'r.4 A5.2 F5.2 D5.2 r.2 F5.4 | r.4 E6.2 C6.2 A5.2 r.2 C6.4 | r.4 D6.2 Bb5.2 F5.2 r.2 Bb5.4 | r.4 D6.2 B5.2 G#5.2 r.2 E5.4', { drums: ['K.......S.......', 'K.......S.....h.', 'K...K...K.K.SSSS'], bass: ['R.......8.......', 'R.......5...3...'], cnt: '1.3.5=........3.' });
    add('e_city', 122, { style: 'arp', drums: ['K...S..hK.K.S...', 'K..hS..hK.K.S.h.', 'K...S..hK.K.S.SS'], bass: ['R.R8R.R8R.R8R.8.', 'R.R8R.R8R.R85.7.'] }, [[A], [B], [C], [B, 3]]);
  }
  { // Башня: злой марш, ре минор; в середине тень главной темы
    const A = P('Dm Bb Gm A Dm C Bb A', `D5.4 r.2 A4.1 D5.1 F5.3 E5.1 D5.4 | F5.4 r.2 D5.1 F5.1 Bb5.3 A5.1 F5.4 | G5.3 A5.1 Bb5.4 r.2 D6.2 Bb5.4 | A5.3 G5.1 E5.4 C#5.2 r.2 A4.4
      | D5.4 r.2 A4.1 D5.1 A5.3 G5.1 F5.4 | E5.4 r.2 G5.1 C6.1 E6.3 D6.1 C6.4 | D6.3 C6.1 Bb5.4 r.2 F5.2 Bb5.4 | C#6.3 B5.1 A5.4 r.2 E5.2 A5.4`);
    const B = P('F C Db A Bb Gm Eb A', `A5.2 C6.2 r.2 C6.1 C6.1 F6.6 r.2 | G5.2 C6.2 r.2 C6.1 C6.1 E6.6 r.2 | Ab5.2 Db6.2 r.2 Db6.1 Db6.1 F6.6 r.2 | E6.3 C#6.1 A5.4 E5.2 r.2 A5.2 C#6.2
      | D6.2 F6.2 r.2 F6.1 F6.1 D6.4 Bb5.4 | Bb5.2 D6.2 r.2 D6.1 D6.1 G6.4 D6.4 | Bb5.3 G5.1 Eb5.4 r.2 G5.2 Bb5.4 | A5.1 A5.1 r.2 A5.1 A5.1 r.2 C#6.3 E6.1 A5.4`, { harm: 1, gtr: ['X...X.xxX.....x.', 'X...X.xxX...X.x.'], drums: ['K.SSS.SSK.S.S.K.', 'K.SSS.SSK.S.SSS.', 'K.S.K.S.K.SSSSSS'], bass: ['R...5.55R...5.3.', 'R...5.558...5.3.'] });
    const C = P('Dm A Dm Gm Bb Eb E7 A', `A5.3 Bb5.3 F5.6 r.4 | A5.3 Bb5.3 E6.6 D6.2 C#6.2 | D6.3 C6.3 A5.4 r.2 F5.2 A5.2 | Bb5.3 A5.1 G5.4 r.2 D5.2 G5.4
      | D6.3 Eb6.3 Bb5.6 r.4 | Bb5.3 C6.3 G6.6 F6.2 Eb6.2 | D6.3 B5.3 G#5.4 r.2 B5.2 D6.2 | C#6.4 r.2 A5.1 A5.1 E6.4 r.4`, { style: 'organ', drums: ['K.....h.S.....h.', 'K.....K.S.....h.', 'K...S.K.S.S.SSSS'], bass: ['R.....5.8.....3.', 'R.....5.3...5...'], cnt: ['............1=5=', '................'] });
    add('e_tower', 112, { style: 'power', organ: 1, gtr: ['X.....xxX.x.X...', 'X...x.xxX...X.x.'], drums: ['K..SS.SSK..SS...', 'K..SS.SSK.K.S.S.', 'K..SS.SSK.S.SSSS'], bass: ['R.....55R.3.5...', 'R.....558...5.3.'] }, [[A], [C], [B]]);
  }

  // --- Боссы ---
  { // Дядя Вадим: рекламный джингл «Бе-ри! О-бе-ды!», тот же мотив в миноре становится погоней
    const A = P('C F G C C A7 Dm G', `G5.1 G5.1 r.2 D6.3 C6.1 E6.2 r.1 A5.3 r.2 | A5.1 A5.1 r.2 D6.3 C6.1 F6.2 r.1 C6.3 r.2 | B5.1 B5.1 r.2 E6.3 D6.1 G6.2 r.1 D6.3 r.2 | C6.2 r.2 C6.2 r.2 E6.1 E6.1 G6.2 C6.4
      | G5.1 G5.1 r.2 D6.3 C6.1 E6.2 r.1 A5.3 r.2 | A5.1 A5.1 r.2 D6.3 C#6.1 E6.2 r.1 G5.3 r.2 | A5.1 A5.1 r.2 E6.3 D6.1 F6.2 r.1 A5.3 r.2 | B5.2 D6.2 r.2 G5.2 D6.2 r.2 G6.4`);
    const B = P('F C D7 G F Ab C G', `A5.3 C6.3 A5.2 F5.2 r.2 C6.4 | G5.3 C6.3 G5.2 E5.2 r.2 C6.4 | A5.3 C6.3 A5.2 F#5.2 r.2 D6.4 | B5.2 r.2 B5.1 C6.1 D6.2 r.2 G5.2 D6.4
      | A5.3 C6.3 F6.2 C6.2 r.2 A5.4 | Ab5.3 C6.3 Eb6.2 C6.2 r.2 Ab5.4 | G5.1 G5.1 r.2 D6.3 C6.1 E6.2 r.1 A5.3 r.2 | D6.1 D6.1 r.2 E6.3 F6.1 D6.2 r.1 B5.3 r.2`, { harm: 1, bass: ['R...5...R.3.5...', 'R...5...8.5.3...'], cnt: ['..........5=....', '..........3=....'] });
    const X = P('Cm Ab Fm G Cm Db Fm G', `G5.1 G5.1 r.2 D6.3 C6.1 Eb6.2 r.1 Ab5.3 r.2 | Ab5.1 Ab5.1 r.2 Db6.3 C6.1 Eb6.2 r.1 Ab5.3 r.2 | Ab5.1 Ab5.1 r.2 Db6.3 C6.1 F6.2 r.1 C6.3 r.2 | B5.1 B5.1 D6.1 D6.1 F6.2 D6.2 r.2 B5.2 G5.4
      | C6.1 D6.1 Eb6.2 r.2 G5.2 C6.1 D6.1 Eb6.2 r.2 G6.2 | F6.1 Eb6.1 Db6.2 r.2 Ab5.2 F6.1 Eb6.1 Db6.2 r.2 Ab5.2 | C6.1 Db6.1 C6.2 r.2 Ab5.2 F6.3 Eb6.1 C6.2 Ab5.2 | B5.1 C6.1 D6.1 F6.1 r.2 D6.2 G6.2 r.2 G5.1 G5.1 r.2`);
    const run = { style: 'power', gtr: ['X.x.X.x.X.x.X.x.', 'X.x.X.x.X..X..X.'], drums: ['K.S.K.S.K.S.K.S.', 'K.S.K.S.K.S.KhSh', 'K.S.K.S.K.S.SSSS'], bass: ['R.R.8.R.5.5.8.5.', 'R.R.8.R.5.3.R.5.'] };
    add('b_vadim', 154, { style: 'oom', drums: ['K.h.S.h.K.h.S.h.', 'K.h.S.h.K.hhS.h.', 'K.h.S.h.S.S.SSS.'], bass: ['R...5...R...5...', 'R...5...R...3.5.'] }, [[A], [B], [X, 0, run], [A, 2, { ...run, harm: 1 }]]);
  }
  { // Кирюшка: жёсткий рифф, «раз-два-три-четыре», подтягивания вверх по аккорду
    const A = P('Am Am Am E Dm Am F E7', `A4.2 A4.1 A4.1 C5.2 A4.4 r.2 D#5.2 D5.2 | A4.2 A4.1 A4.1 C5.2 A4.4 r.2 G4.2 E4.2 | A4.2 A4.1 A4.1 C5.2 A4.4 r.2 D#5.2 E5.2 | E5.2 r.2 E5.2 r.2 G#5.2 r.2 B5.2 r.2
      | D5.2 D5.1 D5.1 F5.2 D5.4 r.2 G#5.2 G5.2 | A4.2 A4.1 A4.1 C5.2 E5.4 r.2 D5.2 C5.2 | F5.2 F5.1 F5.1 A5.2 F5.4 r.2 C6.2 A5.2 | E5.1 E5.1 r.2 G#5.1 G#5.1 r.2 B5.1 B5.1 r.2 D6.2 r.2`);
    const B = P('F G Am Am F G Bb E7', `F5.1 A5.1 C6.6 A5.2 F5.2 r.4 | G5.1 B5.1 D6.6 B5.2 G5.2 r.4 | A5.1 C6.1 E6.6 C6.2 A5.2 r.4 | E6.3 D6.1 C6.2 A5.2 r.2 G5.2 A5.4
      | A5.1 C6.1 F6.6 C6.2 A5.2 r.4 | B5.1 D6.1 G6.6 D6.2 B5.2 r.4 | Bb5.1 D6.1 F6.6 D6.2 Bb5.2 r.4 | E6.2 r.2 D6.2 r.2 B5.1 B5.1 r.2 G#5.2 r.2`, { harm: 1, gtr: ['X.......X.x.X.X.', 'X.......X.x.X.x.'], drums: ['K.h.S.h.K.K.S.h.', 'K.h.S.hKK.K.S.h.', 'K.K.S.K.S.S.SSSS'], bass: ['R.R.R.R.5.5.R.3.', 'R.R.R.R.8.5.3.R.'], cnt: ['............1.5.', '............5.1.'] });
    const C = P('Am Am D F C G F E7', `A5.2 r.6 E5.1 E5.1 r.2 A5.2 r.2 | A5.2 r.2 A5.2 r.2 E5.1 E5.1 r.2 C6.2 r.2 | A5.2 r.2 A5.1 A5.1 r.2 F#5.1 F#5.1 r.2 D6.2 r.2 | A5.1 A5.1 C6.2 r.2 A5.2 F5.2 r.2 C6.4
      | G5.2 r.2 E6.3 D6.1 C6.2 r.2 G5.4 | B5.2 r.2 D6.3 C6.1 B5.2 r.2 G5.4 | A5.2 r.1 C6.1 F6.4 E6.2 r.2 C6.4 | B5.1 B5.1 B5.2 r.2 D6.2 G#5.2 r.2 E6.4`, { gtr: ['X...x.x.X...x.x.', 'X...X...x.x.X...'], drums: ['K...S...K...S...', 'K...S...K.K.S...', 'K.K.S.S.K.K.SSSS'], bass: ['R...R.R.5...R...', 'R...R.R.8.7.5.3.'], cnt: ['....1.1.........', '................'] });
    add('b_kir', 124, { style: 'power', gtr: ['X.xxX.X...X.X.x.', 'X.xxX.X...X.X...'], drums: ['K.KhS..KK.K.S.h.', 'K.KhS..KK..KS.h.', 'K...S...K.S.S.SS'], bass: ['R.RR3.R...R.8.7.', 'R.RR3.R...R.7.5.'] }, [[A], [B], [C], [B, 2]]);
  }
  { // Иван-Не-Иван: фразы по 3, 3, 3 и 5 тактов, мажор спорит с минором; потом сквозняк
    const A = P('G Gm G C Cm D D Eb D', `D5.2 B5.2 G5.4 r.2 A5.2 B5.4 | D5.2 Bb5.2 G5.4 r.2 A5.2 Bb5.4 | r.4 Bb5.1 B5.1 r.2 Bb5.1 B5.1 r.6 | E5.2 C6.2 G5.4 r.2 B5.2 C6.4 | Eb5.2 C6.2 G5.4 r.6 C6.1 B5.1 | A5.3 F#5.3 D5.2 r.8
      | r.3 D5.1 r.3 F#5.1 r.2 A5.2 r.4 | Bb5.3 G5.3 Eb5.2 r.2 G5.2 Bb5.4 | A5.3 F#5.3 D5.4 r.6`);
    const B = P('G Em Gm Eb D', 'G5.3 B5.3 D6.2 r.2 B5.2 G5.4 | G5.3 B5.3 E6.2 r.2 B5.2 G5.4 | G5.3 Bb5.3 D6.2 r.2 Bb5.2 G5.4 | G5.3 Bb5.3 Eb6.2 r.2 D6.2 C6.1 Bb5.1 r.2 | A5.2 r.4 A5.2 r.4 F#5.2 r.2',
      { style: 'drive', harm: 1, drums: ['K.h.S.hhK.K.S.h.', 'K.h.S.hKK.K.S.h.', 'K.....S.....SSSS'], bass: ['R.R.5.R.8.5.3.5.', 'R.R.5.R.R.3.5.8.'], cnt: ['................', '............3.1.'] });
    const C = P('Gm Ebm F D Gm Ebm Cm D', `G6.1 D6.1 Bb5.1 G5.1 r.2 D6.2 Bb5.1 G5.1 D5.2 r.4 | Gb6.1 Eb6.1 Bb5.1 Gb5.1 r.2 Eb6.2 Bb5.1 Gb5.1 Eb5.2 r.4 | F6.1 C6.1 A5.1 F5.1 r.2 C6.2 A5.1 F5.1 C5.2 r.4 | F#6.1 D6.1 A5.1 F#5.1 r.2 D6.2 A5.1 F#5.1 D5.2 r.4
      | G6.1 D6.1 Bb5.1 G5.1 Bb5.1 D6.1 G6.1 D6.1 Bb5.2 r.2 G6.4 | Gb6.1 Eb6.1 Bb5.1 Gb5.1 Bb5.1 Eb6.1 Gb6.1 Eb6.1 Bb5.2 r.2 Gb6.4 | Eb6.3 D6.1 C6.4 r.2 G5.2 C6.4 | F#6.2 r.2 D6.2 r.2 A5.2 r.6`,
      { style: 'arp', drums: ['h.h.h.hhh.h.h.hh', 'h.h.h.hhS.h.h.hh', 'h.h.K.hhS.h.K.SS'], bass: ['R.......5.......', 'R.......8...5...'], cnt: ['............1=5=', '............5=3='] });
    add('b_ivan', 120, { style: 'oom', drums: ['K...h...S...h...', 'K...h...S.....h.', 'K...h.....K...S.'], bass: ['R...5...R...3...', 'R...5.....3.....'] }, [[A], [B], [C], [B, 0, { style: 'power', gtr: ['X..X..X...x.X...', 'X..X..X.X...x.x.'], drums: ['K..KS.hKK.K.S.h.', 'K..KS.hKK.KhS.hh', 'S.....S.....SSSS'] }]]);
  }
  { // Бодряк: прямая бочка на каждую долю, бас в слабые; фа минор
    const A = P('Fm Db Eb C Fm Db Bbm C7', `C6.2 r.1 C6.1 r.2 Ab5.2 C6.2 r.2 F5.4 | Db6.2 r.1 Db6.1 r.2 Ab5.2 F5.2 r.2 Ab5.4 | Bb5.2 r.1 Bb5.1 r.2 G5.2 Bb5.2 r.2 Eb6.4 | C6.2 r.1 C6.1 r.2 G5.2 E5.2 r.2 G5.2 Bb5.2
      | C6.2 r.1 C6.1 r.2 Ab5.2 C6.2 r.2 F5.4 | Db6.2 r.1 Db6.1 r.2 Ab5.2 F6.2 r.2 Db6.4 | Db6.2 r.1 F6.1 r.2 Db6.2 Bb5.2 r.2 F5.4 | E5.2 G5.2 r.2 Bb5.2 C6.2 r.2 E6.4`);
    const B = P('Fm Ab Bbm C7 Fm Db A C7', `F5.1 F5.1 C6.2 r.2 F5.1 F5.1 C6.2 r.2 Eb6.2 C6.2 | Ab5.1 Ab5.1 C6.2 r.2 Ab5.1 Ab5.1 Eb6.2 r.2 F6.2 Eb6.2 | F5.1 F5.1 Db6.2 r.2 F5.1 F5.1 Db6.2 r.2 F6.2 Db6.2 | G5.1 G5.1 C6.2 r.2 G5.1 G5.1 E6.2 r.2 C6.4
      | F5.1 F5.1 C6.2 r.2 F5.1 F5.1 F6.2 r.2 Eb6.2 C6.2 | Ab5.1 Ab5.1 Db6.2 r.2 Ab5.1 Ab5.1 F6.2 r.2 Db6.2 Ab5.2 | A5.1 A5.1 C#6.2 r.2 A5.1 A5.1 E6.2 r.2 C#6.2 A5.2 | C6.2 r.2 C6.1 C6.1 r.2 E6.2 G6.2 r.4`, { style: 'drive', harm: 1, drums: ['K.hhK.hSK.hhK.hS', 'K.hhK.hSK.hhKShS', 'K.hhK.hSK.S.KSSS'], bass: ['..RR..RR..RR..58', '..RR..RR..RR..35'] });
    const C = P('Db Eb Fm Cm Db Eb F C7', `F6.6 Eb6.2 r.2 Db6.2 Ab5.4 | G6.6 F6.2 r.2 Eb6.2 Bb5.4 | C6.3 Eb6.3 F6.4 r.2 C6.2 Ab5.2 | G5.3 Bb5.3 Eb6.4 r.2 C6.2 G5.2
      | Ab5.6 Db6.2 r.2 F6.2 Db6.4 | Bb5.6 Eb6.2 r.2 G6.2 Eb6.4 | A5.3 C6.3 F6.4 r.2 A6.2 F6.2 | E6.1 E6.1 r.2 E6.1 E6.1 r.2 G6.1 G6.1 r.2 Bb5.2 r.2`, { style: 'arp', drums: ['K...K...K...K...', 'K...K...K...K.h.', 'K...K...K.K.KSSS'], bass: ['..R...R...R...R.', '..R...R...5...8.'], cnt: ['........1.3.5...', '........5.3.1...'] });
    add('b_bodryak', 130, { style: 'none', drums: ['K.h.K.h.K.h.K.h.', 'K.h.K.hSK.h.K.h.', 'K.h.K.h.K.h.KSSS'], bass: ['..R...R...R...8.', '..R...R...8...5.'] }, [[A, 0, { cnt: ['..........1.5...', '..........5.1...'] }], [B], [C], [B, 2]]);
  }
  { // Двойник: главная тема в ми миноре с чужим аккордом си-бемоль, середина — та же тема в зеркале (обращение)
    const A = P('Em B C Am Em Bb C B7', `B5.3 C6.3 G5.6 r.2 E5.2 | B5.3 C6.3 F#6.6 E6.2 D#6.2 | E6.3 C6.3 G5.4 r.2 C6.2 B5.2 | A5.3 C6.3 E6.2 r.2 C6.2 B5.2 A5.2
      | B5.3 C6.3 G5.6 r.2 E5.2 | Bb5.3 D6.3 F6.6 E6.2 D6.2 | E6.3 D6.3 C6.4 r.2 G5.2 C6.2 | B5.3 A5.1 F#5.2 r.2 D#5.2 F#5.2 B5.4`);
    const B = P('Am Em C B7', 'E6.2 E6.1 E6.1 r.2 C6.2 E6.3 F6.5 | G6.3 F#6.3 E6.2 B5.6 r.2 | G6.2 G6.1 G6.1 r.2 E6.2 G6.3 C6.5 | D#6.2 B5.1 F#5.1 r.2 B5.2 D#6.2 r.2 F#6.4', { harm: 1, gtr: ['X..X..X.X..X..X.', 'X..X..X.x.x.X...'], drums: ['K.K.S.KhK.K.S.hh', 'K.K.S.KhKKK.S.hh', 'K.S.K.S.KSS.SSSS'], bass: ['R..R..8.5..5..3.', 'R..R..8.5.3.R.R.'] });
    const M = P('Em B F Em Am Bb C B7', `G5.3 F#5.3 B5.6 r.2 D6.2 | F#5.3 E5.3 B4.6 C5.2 D#5.2 | A5.3 G5.3 C6.6 r.2 E6.2 | B5.3 A5.1 G5.2 E5.4 r.2 B4.2 D#5.2
      | C6.3 B5.3 E6.6 r.2 C6.2 | D6.3 C6.3 F6.6 D6.2 Bb5.2 | E6.1 E6.1 r.2 E6.1 E6.1 r.2 G6.4 E6.4 | D#6.1 D#6.1 r.2 F#6.1 F#6.1 r.2 A5.2 F#5.2 D#5.4`, { style: 'organ', drums: ['K..h..h.S..h..h.', 'K..h..K.S..h..h.', 'K..h..K.S.S.SSSS'], bass: ['R.....5.8..7..5.', 'R.....5.3..5..R.'], cnt: ['............5=1=', '............3=5='] });
    add('b_twin', 140, { style: 'power', gtr: ['X..x..X.x.x.X.x.', 'X..x..X.x.X.x.x.'], drums: ['K.hKS.h.K.K.S.h.', 'K.hKS.hKK.K.S.h.', 'K.hKS.K.K.S.SSSS'], bass: ['R.RR..5.R.RR7.5.', 'R.RR..5.8.8.7.5.'] }, [[A], [B], [M], [A, 1, { harm: 1, drums: ['K.KhS.K.K.KhS.hh', 'K.KhS.KKK.KhS.hh', 'K.S.K.S.KSS.SSSS'], bass: ['R.RR8.R.R.RR7.5.', 'R.RR8.R.8.8.7.5.'] }]]);
  }

  // --- Мини-игры ---
  { // Доставка: бег, ре мажор
    const A = P('D D C G Bm F G A', `A5.2 A5.1 B5.1 D6.2 A5.2 r.2 F#5.2 A5.4 | A5.2 A5.1 B5.1 D6.2 F#6.2 r.2 E6.2 D6.4 | G5.2 G5.1 A5.1 C6.2 G5.2 r.2 E5.2 G5.4 | B5.2 B5.1 C6.1 D6.2 G6.2 r.2 D6.2 B5.4
      | B5.2 B5.1 C#6.1 D6.2 B5.2 r.2 F#5.2 B5.4 | A5.2 A5.1 Bb5.1 C6.2 F6.2 r.2 C6.2 A5.4 | B5.3 D6.3 G6.4 F#6.2 D6.4 | E6.1 E6.1 r.2 C#6.1 C#6.1 r.2 A5.2 B5.2 C#6.4`);
    const B = P('G A F# Bm G Bb C A7', `D6.3 B5.3 D6.2 G6.3 F#6.5 | E6.3 C#6.3 A5.2 E6.3 F#6.5 | F#6.3 C#6.3 A#5.2 F#6.3 E6.5 | D6.3 C#6.1 B5.4 r.2 F#5.2 B5.4
      | D6.3 B5.3 D6.2 G6.3 F#6.5 | D6.3 Bb5.3 F6.2 D6.3 F6.5 | E6.2 C6.1 G5.1 r.2 C6.2 E6.2 r.2 G6.4 | C#6.1 D6.1 E6.1 G6.1 r.2 E6.2 C#6.2 A5.2 r.4`, { style: 'power', harm: 1, gtr: ['X..X..X.X..X..X.', 'X..X..X.X.X.x.x.'], drums: ['K.S.K.S.K.S.KhS.', 'K.S.K.S.KKS.KhS.', 'K.S.K.S.K.S.SSSS'], bass: ['R.R.8.R.5.5.8.5.', 'R.R.8.R.5.3.R.R.'], cnt: ['................', '............5=3='] });
    add('m_run', 168, { style: 'drive', drums: ['K.h.S.h.K.K.S.h.', 'K.h.S.hhK.K.S.h.', 'K.h.S.h.K.S.S.SS'], bass: ['R.R.R.5.R.R.8.5.', 'R.R.R.5.8.5.3.R.'] }, [[A], [B], [low(A), 0, { harm: 1, cnt: ['........5.8.5...'.replace(/8/g, '1'), '................'] }]]);
  }
  { // Ночная смена: на цыпочках, ми минор
    const A = P('Em B7 Em Bb Am Em C B7', `E5.1 r.1 B4.1 r.1 E5.2 G5.2 r.2 F#5.1 F5.1 E5.2 r.2 | D#5.1 r.1 B4.1 r.1 D#5.2 A5.2 r.2 G5.1 G#5.1 A5.2 r.2 | B5.1 r.1 G5.1 r.1 B5.2 E6.2 r.2 D6.1 C#6.1 B5.2 r.2 | Bb5.3 F5.1 D5.2 r.2 Bb5.3 F5.1 r.4
      | C6.1 r.1 A5.1 r.1 C6.2 E6.2 r.2 D6.1 D#6.1 E6.2 r.2 | B5.1 r.1 G5.1 r.1 B5.2 E5.2 r.2 F#5.1 G5.1 B5.2 r.2 | G5.2 C6.4 G5.2 r.2 E5.2 F#5.1 G5.1 r.2 | F#5.2 B5.4 A5.2 D#5.2 r.2 B4.1 B4.1 r.2`);
    const B = P('G F#7 B7 Em C Cm B7 Em', `D6.3 B5.3 G5.2 r.2 B5.2 D6.4 | E6.3 C#6.3 A#5.2 r.2 C#6.2 E6.4 | D#6.3 B5.3 F#5.2 r.2 A5.2 B5.4 | G5.1 F#5.1 E5.2 r.4 E6.1 E6.1 r.2 B5.2 r.2
      | E6.3 C6.3 G5.2 r.2 C6.2 E6.4 | Eb6.3 C6.3 G5.2 r.2 C6.2 Eb6.4 | D#6.1 D#6.1 r.2 A5.1 A5.1 r.2 F#5.1 F#5.1 r.2 D#5.2 r.2 | E5.2 r.2 G5.1 F#5.1 r.2 E5.2 r.6`, { harm: 1, drums: ['K..hS..hK.K.S..h', 'K..hS..hK.K.S.hh', 'K.h.S.h.K...S.SS'], bass: ['R...5...R.3.5...', 'R...5...8.5.3...'], cnt: ['........5.1.....', '........3.1.....'] });
    add('m_night', 122, { style: 'oom', drums: ['K..h..h.K..h..h.', 'K..h..h.S..h..h.', 'K..h..h.S...S.S.'], bass: ['R...5...R...5.3.', 'R...5...3...5...'] }, [[A], [B]]);
  }
  { // Розлив: шестерёнки по три шестнадцатых поверх ровного хода ленты, до мажор
    const A = P('C D F G C Ab Bb G', `C5.1 G5.2 C5.1 G5.2 C6.2 r.1 C5.1 G5.2 E5.2 r.2 | D5.1 A5.2 D5.1 A5.2 D6.2 r.1 D5.1 A5.2 F#5.2 r.2 | C5.1 F5.2 C5.1 F5.2 A5.2 r.1 C5.1 F5.2 C6.2 r.2 | D6.1 D6.1 r.2 B5.1 B5.1 r.2 G5.2 r.2 D5.4
      | C5.1 G5.2 C5.1 G5.2 C6.2 r.1 C5.1 G5.2 E5.2 r.2 | Eb5.1 Ab5.2 Eb5.1 Ab5.2 C6.2 r.1 Eb5.1 Ab5.2 Eb6.2 r.2 | F5.1 Bb5.2 F5.1 Bb5.2 D6.2 r.1 F5.1 Bb5.2 F6.2 r.2 | G6.2 r.2 D6.1 D6.1 r.2 B5.2 r.2 G5.2 r.2`, { cnt: ['..............1.', '..............5.'] });
    const B = P('Am Em F C Am D F G', `E6.3 C6.3 A5.2 E6.2 D6.2 C6.4 | B5.3 G5.3 E5.2 B5.2 C6.2 B5.4 | A5.3 C6.3 F6.2 C6.2 A5.2 C6.4 | G5.3 C6.3 E6.2 r.2 D6.2 C6.4
      | E6.3 C6.3 A5.2 E6.2 F6.2 E6.4 | F#6.3 D6.3 A5.2 F#6.2 E6.2 D6.4 | F6.1 F6.1 r.2 C6.1 C6.1 r.2 A5.2 C6.2 F6.4 | D6.1 B5.1 G5.2 r.2 B5.2 D6.2 r.2 G6.2 r.2`, { style: 'drive', harm: 1, drums: ['K.hhS.h.K.K.S.hh', 'K.hhS.hKK.K.S.hh', 'K.hhS.K.K.S.SSSS'], bass: ['R..R..R.5..5..3.', 'R..R..R.8..5..3.'], cnt: ['..1.5.1.5.......', '................'] });
    const C = P('Am F C G F E7 Am G', `A4.1 C5.1 E5.2 r.2 A4.1 C5.1 E5.2 r.2 D5.2 C5.2 | A4.1 C5.1 F5.2 r.2 A4.1 C5.1 F5.2 r.2 E5.2 C5.2 | G4.1 C5.1 E5.2 r.2 G4.1 C5.1 G5.2 r.2 E5.4 | D5.2 r.2 G5.1 G5.1 r.2 B5.2 r.2 D6.4
      | C6.2 A5.1 C6.1 F6.2 C6.2 A5.2 r.2 C6.4 | B5.2 G#5.1 B5.1 E6.2 B5.2 G#5.2 r.2 D6.4 | C6.1 B5.1 A5.2 r.2 E5.1 E5.1 A5.2 C6.2 E6.4 | D6.1 D6.1 r.2 B5.1 B5.1 r.2 G5.2 A5.2 B5.4`, { style: 'power', gtr: ['X..x..X...x.x...', 'X..x..X...X.X...'], drums: ['K..hS..hK..hS.h.', 'K..hS..hK.K.S.h.', 'K.K.S.K.S.S.SSSS'], bass: ['R..R..5.R..R..3.', 'R..R..5.8..5..3.'] });
    add('m_fill', 134, { style: 'none', drums: ['K.h.h.hhK.h.S.h.', 'K.h.h.hhK.h.S.hS', 'K.h.S.h.K.S.S.SS'], bass: ['R..5..R..5..R.5.', 'R..5..R..5..8.3.'] }, [[A], [B], [C], [B, 0, { cnt: ['..............5.', '........1.5.....'] }]]);
  }
  { // Передел района: пиццикато с хитрым прищуром, соль минор
    const A = P('Gm D7 Gm Eb Cm Gm A7 D7', `G5.1 r.2 D5.1 Bb4.2 D5.2 r.2 G5.1 A5.1 Bb5.2 r.2 | A5.1 r.2 F#5.1 D5.2 F#5.2 r.2 A5.1 Bb5.1 C6.2 r.2 | Bb5.1 r.2 G5.1 D5.2 G5.2 r.2 Bb5.1 C6.1 D6.2 r.2 | Bb5.3 G5.1 Eb5.2 r.2 G5.1 r.1 Bb5.1 r.1 Eb6.2 r.2
      | Eb6.1 r.2 C6.1 G5.2 C6.2 r.2 Eb6.1 D6.1 C6.2 r.2 | D6.1 r.2 Bb5.1 G5.2 Bb5.2 r.2 D6.1 C6.1 Bb5.2 r.2 | C#6.3 A5.1 G5.2 r.2 E5.1 r.1 G5.1 r.1 C#6.2 r.2 | D6.2 r.2 C6.1 A5.1 F#5.2 D5.2 r.6`);
    const B = P('Eb F Bb G Cm Ab D7 Gm', `G5.6 Bb5.2 r.2 Eb6.2 D6.1 C6.1 r.2 | A5.6 C6.2 r.2 F6.2 Eb6.1 D6.1 r.2 | D6.3 F6.3 Bb5.4 r.2 C6.2 D6.2 | B5.3 D6.3 G5.4 r.2 B5.2 D6.2
      | Eb6.6 D6.2 r.2 C6.2 G5.4 | Ab5.3 C6.3 Eb6.4 r.2 C6.2 Ab5.2 | A5.1 r.1 C6.1 r.1 F#6.2 r.2 D6.1 r.1 A5.1 r.1 F#5.2 r.2 | G5.2 r.2 D5.1 D5.1 r.2 G5.2 r.6`, { style: 'arp', harm: 1, drums: ['K..h..K.S..h..h.', 'K..h..K.S..hh.h.', 'K..hS...K.S.S...'], cnt: ['..1.5.1.........', '..5.3.1.........'] });
    add('m_turf', 112, { style: 'none', drums: ['K..h..h...h.h...', 'K..h..h.S.h.h...', 'K..h..h.S...K.S.'], bass: ['R..5..8.R..5..3.', 'R..5..8.5..3..R.'] }, [[A], [B]]);
  }

  // --- Главы: бар, Муром, Барселона и их боссы, двор ---
  { // Бар: рок-н-ролл на блюзовом квадрате, фа
    const A = P('F7 F7 F7 F7 Bb7 Bb7 F7 F7 C7 Bb7 F7 C7', `F4.2 Ab4.1 A4.1 C5.2 r.2 D5.2 C5.2 r.4 | F4.2 Ab4.1 A4.1 C5.2 r.2 Eb5.4 D5.2 r.2 | F4.2 Ab4.1 A4.1 C5.2 r.2 D5.2 C5.2 r.4 | r.4 F5.1 Eb5.1 C5.2 Ab4.1 A4.1 F4.2 r.4
      | Bb4.2 Db5.1 D5.1 F5.2 r.2 G5.2 F5.2 r.4 | Bb4.2 Db5.1 D5.1 F5.2 r.2 Ab5.4 G5.2 r.2 | F4.2 Ab4.1 A4.1 C5.2 r.2 D5.2 C5.2 r.4 | r.4 A4.1 C5.1 Eb5.2 D5.1 C5.1 A4.2 F4.4
      | C5.2 Eb5.1 E5.1 G5.2 r.2 Bb5.2 G5.2 r.4 | Bb5.1 Ab5.1 F5.2 D5.2 r.2 Bb4.2 Db5.1 D5.1 F5.4 | F5.2 r.2 Eb5.1 r.1 C5.2 Ab4.1 A4.1 F4.2 r.4 | C5.1 C5.1 r.2 C5.1 C5.1 r.2 E5.2 G5.2 r.4`);
    const B = P('F7 Bb7 F7 C7 F7 D7 G7 C7', `F4.2 F4.2 r.4 C6.1 B5.1 Bb5.1 A5.1 Ab5.4 | Bb4.2 Bb4.2 r.4 D6.1 Db6.1 C6.1 B5.1 Bb5.4 | F4.2 F4.2 r.4 Eb6.1 D6.1 Db6.1 C6.1 A5.4 | C5.1 C5.1 C5.1 C5.1 r.4 G5.1 F#5.1 G5.1 Bb5.1 E6.4
      | F5.2 A5.2 C6.4 r.2 C6.2 D6.2 C6.2 | A5.2 C6.2 F#6.4 r.2 D6.2 C6.2 A5.2 | B5.2 D6.2 F6.4 r.2 D6.2 B5.2 G5.2 | C6.1 C6.1 r.2 E6.1 E6.1 r.2 G6.4 r.4`, { style: 'none', drums: ['K.K.....h.h.S...', 'K.K.....h.h.S.SS'], bass: ['R.R.....5.7.8...'] });
    add('e_bar', 148, { style: 'oom', drums: ['K.h.S.h.K.K.S.h.', 'K.h.S.hhK.K.S.h.', 'K.h.S.h.K.S.SSSS'], bass: ['R.3.5.7.8.7.5.3.', 'R.3.5.7.8.7.5.R.'] }, [[A], [B], [A, 0, { style: 'power', gtr: ['X.x.X.x.X.x.X...'], cnt: ['............3.5.', '............7.5.'] }]]);
  }
  { // Муром: перезвон, «Во поле берёза стояла», богатырский шаг, «Калинка» с разгоном; ре минор
    const Z = P('Dm C Dm A', 'D6.2 C6.2 A5.2 G5.2 D5.8 | E6.2 C6.2 G5.2 E5.2 C5.8 | D6.1 A5.1 F5.1 A5.1 D6.1 A5.1 F5.1 A5.1 D6.1 A5.1 F5.1 A5.1 D5.4 | E6.1 C#6.1 A5.1 C#6.1 E6.1 C#6.1 A5.1 C#6.1 A5.4 r.4', { drums: ['................'], bass: ['R.......R.......'], style: 'none', cnt: ['........1=======', '....5===........'] });
    const F = P('Dm Am A7 C Am A7 Dm Dm', `A5.2 A5.2 A5.2 A5.2 G5.4 F5.2 F5.2 | E5.4 D5.4 A5.2 A5.2 C6.2 A5.2 | G5.2 G5.2 F5.2 F5.2 E5.4 D5.4 | E5.6 F5.2 G5.4 F5.2 F5.2 | E5.4 D5.4 E5.6 F5.2 | G5.4 F5.2 F5.2 E5.4 D5.4
      | D5.1 D5.1 r.2 D5.1 D5.1 r.2 F5.2 E5.2 D5.4 | A4.1 A4.1 r.2 C5.1 C5.1 r.2 D5.2 r.6`);
    const B = P('Dm C Gm Dm Bb F Gm A', `D4.6 E4.2 F4.4 A4.4 | G4.6 F4.2 E4.4 C4.4 | Bb4.6 A4.2 G4.4 D4.4 | F4.4 E4.2 F4.2 D4.8 | D5.6 C5.2 Bb4.4 F4.4 | C5.6 Bb4.2 A4.4 F4.4 | Bb4.2 A4.2 G4.4 D5.4 Bb4.4 | A4.4 C#5.4 E5.4 r.4`, { style: 'power', harm: 1, gtr: ['X.....x.X...x.x.'], drums: ['K...S...K.K.S...', 'K...S...K.S.S.SS'], bass: ['R...R...5...R...'] });
    const K = P('A7 Dm A7 Dm A7 A7 A7 Dm', `G5.4 E5.2 F5.2 G5.4 E5.2 F5.2 | G5.4 F5.2 E5.2 D5.4 A5.4 | G5.4 E5.2 F5.2 G5.4 E5.2 F5.2 | G5.4 F5.2 E5.2 D5.8 | G5.2 E5.1 F5.1 G5.2 E5.1 F5.1 G5.2 F5.1 E5.1 D5.2 A5.2 | G5.2 E5.1 F5.1 G5.2 E5.1 F5.1 G5.2 F5.1 E5.1 D5.2 A5.2
      | G6.2 E6.1 F6.1 G6.2 E6.1 F6.1 G6.2 F6.1 E6.1 D6.2 A6.2 | D6.2 r.2 A5.2 r.2 D5.2 r.6`, { style: 'drive', drums: ['K.h.S.h.K.h.S.h.', 'K.hhS.hhK.K.S.hh', 'K.S.K.S.K...S...'], bass: ['R...5...R...5...', 'R...5...R.5.8.5.'] });
    add('e_murom', 126, { style: 'oom', drums: ['K...S...K.h.S...', 'K...S.h.K.h.S.h.', 'K...S...K.S.S.S.'], bass: ['R...5...R...5...'] }, [[Z], [F], [B], [F, 0, { style: 'drive', harm: 1, drums: ['K.h.S.h.K.K.S.h.', 'K.h.S.h.K.S.SSSS'], bass: ['R.R.5.R.R.R.8.5.'] }], [K]]);
  }
  { // Барселона: румба, ля минор, каденция к ми; хук поётся «Бар-се-ло-на»
    const A = P('Am G F E Am G F E', `r.2 E5.1 E5.1 F5.2 E5.6 r.2 A5.2 | r.2 D5.1 D5.1 E5.2 D5.6 r.2 B4.2 | r.2 C5.1 C5.1 D5.2 C5.2 A4.2 C5.2 F5.4 | E5.1 F5.1 E5.1 D5.1 E5.2 r.2 G#4.2 r.2 B4.2 r.2
      | r.2 E5.1 E5.1 F5.2 E5.2 r.2 A5.2 C6.4 | r.2 B5.1 B5.1 C6.2 B5.6 r.2 G5.2 | A5.1 Bb5.1 A5.1 G5.1 F5.2 r.2 A5.1 Bb5.1 A5.1 G5.1 F5.4 | E5.2 r.2 F5.1 E5.1 D5.1 E5.1 G#5.4 r.4`);
    const B = P('F G C Am F G E E', `A5.3 A5.1 r.2 C6.2 A5.2 G5.2 F5.4 | B5.3 B5.1 r.2 D6.2 B5.2 A5.2 G5.4 | C6.3 C6.1 r.2 E6.2 D6.2 C6.2 G5.4 | A5.2 C6.2 r.2 B5.1 C6.1 A5.4 r.4
      | A5.3 A5.1 r.2 C6.2 F6.4 E6.2 C6.2 | D6.3 D6.1 r.2 B5.2 G6.4 F6.2 D6.2 | E6.1 F6.1 E6.1 D6.1 B5.2 r.2 E6.1 F6.1 E6.1 D6.1 B5.4 | G#5.2 B5.2 r.2 E5.1 E5.1 E5.2 r.6`, { harm: 1, bass: ['R..R..5.8..8..5.', 'R..R..5.8..5..3.'] });
    const C = P('Am G F E', 'A4.1 C5.1 E5.1 C5.1 A4.2 r.2 A4.1 C5.1 E5.1 C5.1 A4.4 | G4.1 B4.1 D5.1 B4.1 G4.2 r.2 G4.1 B4.1 D5.1 B4.1 G4.4 | F4.1 A4.1 C5.1 A4.1 F4.2 r.2 F4.1 A4.1 C5.1 A4.1 F5.4 | E5.2 r.2 E5.2 r.10', { style: 'none', drums: ['h.hSh.S.h.hSh.S.', 'S..S..S...S.S...'], bass: ['R.......5.......'] });
    add('e_bcn', 116, { style: 'oom', drums: ['K.hSh.S.K.hSh.S.', 'K.hSh.S.K.hSh.Sh', 'K.hSh.S.K.S.S.SS'], bass: ['R..R..5.R..R..5.', 'R..R..5.R..5..3.'] }, [[A], [B], [C], [A, 0, { style: 'power', gtr: ['X..X..X.x.xxX.X.'], harm: 1 }], [B, 2]]);
  }
  { // Илюша: лаунж-вопрос, «прикол» с тактом тишины, румба; ре минор
    const A = P('Dm G7 C A7 Dm G7 Bb A7', `A4.1 A4.1 C5.1 D5.1 r.2 C#5.1 D5.1 F5.2 A5.4 r.2 | B4.1 B4.1 D5.1 F5.1 r.2 E5.1 F5.1 G5.2 B5.4 r.2 | C5.1 C5.1 E5.1 G5.1 r.2 F#5.1 G5.1 B5.2 C6.4 r.2 | Bb5.3 A5.3 G5.2 E5.2 r.2 C#5.2 r.2
      | A4.1 A4.1 C5.1 D5.1 r.2 C#5.1 D5.1 F5.2 A5.4 r.2 | B4.1 B4.1 D5.1 F5.1 r.2 E5.1 F5.1 G5.2 B5.4 r.2 | D5.1 D5.1 F5.1 Bb5.1 r.2 A5.1 Bb5.1 D6.2 F6.4 r.2 | E6.2 r.2 C#6.1 C#6.1 r.2 A5.4 r.4`);
    const J = P('Dm Dm Gm A7', 'D5.2 F5.2 A5.2 r.2 D6.2 r.2 C#6.2 r.2 | C6.1 r.1 C6.1 r.1 B5.1 r.1 Bb5.1 r.1 A5.4 r.4 | Bb5.1 r.1 Bb5.1 r.1 A5.1 r.1 Ab5.1 r.1 G5.4 r.4 | A5.2 r.14', { style: 'none', drums: ['K...h...S...h...', 'K...............'], bass: ['R...5...R...5...', 'R...5...R...5...', 'R...5...R...5...', 'R...............'], cnt: null });
    const C = P('Dm C Bb A Dm C Bb A7', `r.2 A5.1 A5.1 Bb5.2 A5.6 F5.2 D5.2 | r.2 G5.1 G5.1 A5.2 G5.6 E5.2 C5.2 | r.2 F5.1 F5.1 G5.2 F5.2 D5.2 F5.2 Bb5.4 | A5.1 Bb5.1 A5.1 G5.1 A5.2 r.2 C#6.2 r.2 E6.2 r.2
      | r.2 D6.1 D6.1 Eb6.2 D6.6 A5.2 F5.2 | r.2 C6.1 C6.1 D6.2 C6.6 G5.2 E5.2 | Bb5.1 C6.1 D6.2 r.2 F6.4 D6.2 Bb5.4 | A5.1 A5.1 r.2 C#6.1 C#6.1 r.2 G6.4 E6.4`, { style: 'power', harm: 1, gtr: ['X..X..X.x.xxX.X.'], drums: ['K.hSh.S.K.hSh.S.', 'K.hSK.S.K.hSK.Sh', 'K..S..S.K.S.SSSS'], bass: ['R..R..5.8..8..5.'] });
    add('b_ilia', 124, { style: 'oom', drums: ['K..hS.h.K.K.S.h.', 'K..hS.h.K.K.S.hh', 'K..hS.h.K.S.S.SS'], bass: ['R..5..8.R..5..3.'], cnt: ['............3.5.', '................'] }, [[A], [J], [C], [A, 2, { style: 'drive', harm: 1 }], [J, 2], [C, 2]]);
  }
  { // Охрана: низкое «рюк-зак» с тритоном против жалобы Никиты сверху; до минор
    const A = P('Cm Cm Fm G Cm Ab Db G', `C4.2 r.2 C4.2 Gb4.4 F4.2 Eb4.2 r.2 | r.4 G5.1 Ab5.1 G5.1 F5.1 Eb5.2 D5.2 C5.4 | F4.2 r.2 F4.2 B4.4 Bb4.2 Ab4.2 r.2 | r.4 D6.1 Eb6.1 D6.1 C6.1 B5.2 Ab5.2 G5.4
      | C4.2 r.2 C4.2 Gb4.4 F4.2 Eb4.2 r.2 | r.4 C6.1 Db6.1 C6.1 Bb5.1 Ab5.2 G5.2 Eb5.4 | Db4.2 r.2 Db4.2 G4.4 F4.2 Ab4.2 r.2 | G4.1 G4.1 r.2 B4.1 B4.1 r.2 D5.2 F5.2 Ab5.4`);
    const B = P('Fm Cm G Cm Fm Cm D7 G', `Ab5.2 F5.2 C5.2 F5.2 Ab5.2 C6.2 Bb5.2 Ab5.2 | G5.2 Eb5.2 C5.2 Eb5.2 G5.4 r.4 | F5.2 D5.2 B4.2 D5.2 F5.2 Ab5.2 G5.2 F5.2 | Eb5.2 G5.2 C6.4 r.4 C5.1 C5.1 r.2
      | Ab5.2 F5.2 C5.2 F5.2 C6.2 F6.2 Eb6.2 C6.2 | G5.2 C6.2 Eb6.4 D6.2 C6.2 G5.4 | F#5.2 A5.2 C6.2 A5.2 D6.4 C6.4 | B5.1 B5.1 r.2 B5.1 B5.1 r.2 G5.2 r.6`, { style: 'drive', harm: 1, drums: ['K.S.K.S.K.S.K.S.', 'K.S.K.S.K.S.SSSS'], bass: ['R.R.8.R.5.5.8.5.'] });
    add('b_gena', 112, { style: 'power', gtr: ['X...X.X...x.x...', 'X.......x.x.X...'], drums: ['K...S...K.K.S...', 'K...S.h.K.h.S.h.', 'K...S...K.S.S.SS'], bass: ['R...R.R.....5...', 'R.......5.3.R...'] }, [[A], [B], [A, 2, { drums: ['K.h.S.h.K.K.S.h.', 'K.hhS.h.K.K.S.SS'] }], [B, 2]]);
  }
  { // Двор: лучшие части старой темы босса без «бульканья»
    const B = P('Em G Am B7', 'E5.2 E5.1 E5.1 r.2 G5.4 F5.2 E5.4 | G5.2 G5.1 G5.1 r.2 B5.4 A5.2 G5.4 | A5.2 A5.1 A5.1 r.2 C6.4 B5.2 A5.4 | B5.2 B5.1 B5.1 r.2 D#6.4 C6.2 B5.4');
    const D = P('Em C Am B7', 'E6.3 G6.3 B5.4 F#6.2 E6.4 | C6.3 E6.3 G5.4 D6.2 C6.4 | A5.3 C6.3 E6.2 r.2 F6.2 E6.4 | D#6.3 C6.1 B5.2 r.2 F#5.2 r.2 B5.4', { harm: 1, gtr: ['X..X..X.X..X..X.', 'X..X..X.X.x.X.x.'] });
    add('e_yard', 146, { style: 'power', gtr: ['X...x.X...x.X...', 'X...x.X...X.x.x.'], drums: ['K.h.S.h.K.h.S.h.', 'K.h.S.h.K.K.S.h.', 'K.h.S.K.K.S.S.SS'], bass: ['R.R.R.5.R.R.3.5.', 'R.R.R.5.8.7.5.R.'] }, [[low(B)], [B], [D], [low(B), 1], [B, 1], [D, 1]]);
  }

  // --- Новые мини-игры ---
  { // «Верните бутылки!»: мелодия скачет, как Никита по головам, в середине долгий полёт; соль мажор
    const A = P('G G C D G Em A7 D7', `D5.2 G5.2 B5.2 G5.2 D6.4 B5.4 | r.2 D6.1 D6.1 B5.2 G5.2 A5.2 B5.2 D5.4 | E5.2 G5.2 C6.2 G5.2 E6.4 C6.4 | r.2 D6.1 C6.1 A5.2 F#5.2 A5.2 C6.2 D6.4
      | D5.2 G5.2 B5.2 G5.2 G6.4 D6.4 | r.2 E6.1 E6.1 B5.2 G5.2 B5.2 D6.2 E6.4 | C#6.1 E6.1 r.2 C#6.1 A5.1 r.2 G5.2 A5.2 C#6.4 | D6.1 D6.1 r.2 C6.1 C6.1 r.2 A5.2 F#5.2 D5.4`);
    const B = P('Em Bm C G Am Cm G D7', `B5.6 G5.2 E5.2 G5.2 B5.4 | F#5.3 B5.3 D6.6 r.2 B5.2 | C6.6 G5.2 E5.2 G5.2 C6.4 | D6.3 B5.3 G5.6 r.2 D5.2
      | E5.2 A5.2 C6.2 E6.6 D6.2 C6.2 | Eb6.3 C6.3 G5.4 r.2 G5.2 C6.2 | B5.2 D6.2 G6.6 F#6.2 E6.4 | D6.1 D6.1 r.2 D6.1 D6.1 r.2 F#5.2 A5.2 C6.4`, { style: 'drive', harm: 1, drums: ['K.h.S.h.K.K.S.h.', 'K.h.S.hhK.K.S.h.', 'K.h.S.K.K.S.SSSS'], bass: ['R...R.5.8...5.3.', 'R...R.5.8.5.3.R.'] });
    add('m_fly', 152, { style: 'oom', drums: ['K.h.S.h.K.h.S.h.', 'K.h.S.h.K.K.S.h.', 'K.h.S.K.K.S.S.SS'], bass: ['R...5...R...5...', 'R...5...8.5.3.5.'] }, [[A], [B], [A, 2, { harm: 1, cnt: ['........5.3.1...', '............3=5='] }]]);
  }
  { // «Закинь рюкзак»: крадёмся внизу, разбег по полутонам, полёт и «плюх»; соль минор
    const A = P('Gm D7 Gm Cm Gm Eb A7 D7', `G4.2 r.2 Bb4.1 A4.1 G4.2 D4.2 r.2 F#4.2 r.2 | A4.2 r.2 C5.1 Bb4.1 A4.2 F#4.2 r.2 A4.2 r.2 | D5.1 D#5.1 E5.1 F5.1 F#5.1 G5.1 A5.1 Bb5.1 D6.4 r.4 | G5.2 Eb5.2 C5.2 r.2 G4.2 r.6
      | G4.2 r.2 Bb4.1 A4.1 G4.2 D5.2 r.2 Bb4.2 r.2 | G4.2 r.2 Bb4.1 C5.1 Eb5.2 G5.2 r.2 Eb5.2 r.2 | E5.1 F5.1 F#5.1 G5.1 G#5.1 A5.1 B5.1 C#6.1 E6.4 r.4 | C6.2 A5.2 F#5.2 r.2 D5.2 r.2 D5.2 r.2`);
    const B = P('Bb F Gm D7 Eb Bb C7 D7', `D5.2 F5.2 r.2 D5.2 Bb5.3 A5.1 F5.4 | C5.2 F5.2 r.2 C5.2 A5.3 G5.1 F5.4 | Bb5.2 D6.2 r.2 Bb5.2 G5.4 r.4 | F#5.1 G5.1 A5.1 C6.1 r.2 A5.2 D5.4 r.4
      | G5.2 Bb5.2 r.2 G5.2 Eb6.3 D6.1 Bb5.4 | F5.2 Bb5.2 r.2 F5.2 D6.3 C6.1 Bb5.4 | E5.2 G5.2 Bb5.2 r.2 C6.2 Bb5.2 G5.4 | F#5.1 r.1 A5.1 r.1 C6.1 r.1 F#5.1 r.1 D5.4 r.4`, { style: 'drive', harm: 1, drums: ['K.h.S.h.K.K.S.h.', 'K.h.S.hhK.K.S.h.', 'K.h.S.h.K.S.SSS.'], bass: ['R..R5.R.8..5R.3.', 'R..R5.R.8.5.3.R.'] });
    add('m_throw', 126, { style: 'none', drums: ['K..h..h.S..h..h.', 'K..h..h.S..hK.h.', 'K..h..S...S.S...'], bass: ['R...5...R...5.3.', 'R...5...8...5...'] }, [[A], [B], [A, 0, { style: 'oom', cnt: ['..........5.3.1.', '................'], drums: ['K.h.S.h.K.hhS.h.', 'K.h.S.h.K.K.S.h.', 'K.h.S.S...S.SSS.'] }]]);
  }
  { // «Сорок этажей»: плясовая лезет вверх на тон, а в конце съезжает по перилам; ля минор
    const A = P('Am Dm E7 Am Am G C E7', `A4.1 B4.1 C5.1 D5.1 E5.2 E5.2 F5.1 E5.1 D5.1 C5.1 E5.2 r.2 | D5.1 E5.1 F5.1 G5.1 A5.2 A5.2 G5.1 F5.1 E5.1 D5.1 F5.2 r.2 | E5.1 F5.1 G#5.1 A5.1 B5.2 B5.2 D6.2 B5.2 G#5.2 r.2 | A5.1 A5.1 E5.1 E5.1 C5.2 E5.2 A5.4 r.4
      | C6.2 B5.1 C6.1 A5.2 E5.2 C6.2 B5.1 C6.1 A5.4 | B5.2 A5.1 B5.1 G5.2 D5.2 B5.2 A5.1 B5.1 G5.4 | E5.1 G5.1 C6.1 G5.1 E5.1 G5.1 C6.1 G5.1 E6.4 C6.4 | B5.1 B5.1 r.2 G#5.1 G#5.1 r.2 E5.4 r.4`);
    const B = P('F C Dm Am F C E7 Am', `A5.4 C6.2 A5.2 F5.2 A5.2 r.4 | G5.4 C6.2 G5.2 E5.2 G5.2 r.4 | F5.1 F5.1 F5.1 F5.1 A5.2 F5.2 D5.1 D5.1 D5.1 D5.1 F5.4 | E5.1 E5.1 E5.1 E5.1 A5.2 E5.2 C5.4 r.4
      | A5.2 C6.2 F6.4 E6.2 C6.2 A5.4 | G5.2 C6.2 E6.4 D6.2 C6.2 G5.4 | E6.1 D6.1 B5.1 G#5.1 E6.1 D6.1 B5.1 G#5.1 E5.2 G#5.2 B5.4 | C6.2 A5.2 r.2 E5.1 E5.1 A5.4 r.4`, { style: 'drive', harm: 1, drums: ['K.h.S.h.K.h.S.h.', 'K.h.S.hhK.K.S.h.', 'K.h.S.h.K.S.SSSS'], bass: ['R.5.R.5.R.5.3.5.', 'R.5.R.5.8.5.3.R.'] });
    const T = P('E7 E7', 'E6.1 D#6.1 D6.1 C#6.1 C6.1 B5.1 Bb5.1 A5.1 G#5.1 G5.1 F#5.1 F5.1 E5.4 | E5.2 r.2 G#4.2 r.2 B4.2 r.2 E5.2 r.2', { style: 'none', harm: 0, drums: ['h.h.h.h.h.h.K...', 'K...K...K.S.SSSS'], bass: ['8.7.5.3.R.......', 'R...3...5...R...'], cnt: null });
    add('m_izba', 138, { style: 'oom', drums: ['K...S...K...S.h.', 'K...S...K.K.S.h.', 'K...S...K.S.S.S.'], bass: ['R...5...R...5...', 'R...5...R.3.5...'] }, [[A], [B], [A, 2, { style: 'oom', harm: 1, drums: ['K.h.S.h.K.h.S.h.', 'K.h.S.h.K.K.S.hh', 'K.h.S.K.K.S.SSS.'] }], [B, 2, { style: 'power', gtr: ['X..x..X.x.x.X...', 'X..x..X.X...x.x.'] }], [T]]);
  }
  { // «Займи лежак»: ленивая босанова, посередине сёрф-гитара — соперник встал с шезлонга; до мажор
    const A = P('C A7 Dm G7 C Eb Dm G7', `r.2 G5.2 E5.3 G5.5 r.2 E5.2 | r.2 G5.2 E5.3 C#5.5 r.4 | r.2 F5.2 D5.3 F5.5 r.2 A5.2 | G5.3 F5.3 D5.4 r.2 B4.2 D5.2
      | r.2 G5.2 E5.3 C6.5 r.2 B5.2 | Bb5.3 G5.3 Eb5.6 r.4 | A5.2 F5.2 r.2 D5.2 E5.1 F5.1 r.2 A5.4 | B5.1 r.1 B5.1 r.1 A5.1 r.1 G5.1 r.1 F5.4 r.4`, { cnt: ['............3.5.', '................'] });
    const B = P('F Fm C A7 Dm G7 C G7', `A5.4 C6.2 A5.4 F5.2 A5.4 | Ab5.4 C6.2 Ab5.4 F5.2 Ab5.4 | G5.3 E5.3 C6.6 r.4 | C#6.2 r.2 A5.2 G5.2 E5.4 r.4
      | D5.2 F5.2 A5.2 D6.2 C6.4 A5.4 | B5.2 D6.2 F6.2 D6.2 B5.4 r.4 | E6.3 D6.3 C6.4 r.2 G5.2 E5.2 | F5.2 r.2 D5.1 D5.1 r.2 B4.4 r.4`, { style: 'arp', harm: 1 });
    const C = P('Am Am F G Am C Dm G7', `A4.1 A4.1 C5.1 A4.1 D5.2 C5.2 A4.1 A4.1 C5.1 A4.1 E5.4 | A4.1 A4.1 C5.1 A4.1 D5.2 E5.2 G5.2 E5.2 C5.4 | F4.1 F4.1 A4.1 F4.1 C5.2 A4.2 F4.1 F4.1 A4.1 F4.1 C5.4 | G4.1 G4.1 B4.1 G4.1 D5.2 B4.2 G5.2 F5.2 D5.4
      | A4.1 A4.1 C5.1 A4.1 D5.2 C5.2 A4.1 A4.1 C5.1 A4.1 E5.4 | C5.1 C5.1 E5.1 C5.1 G5.2 E5.2 C6.2 G5.2 E5.4 | D5.1 D5.1 F5.1 D5.1 A5.2 F5.2 D6.2 A5.2 F5.4 | G5.2 r.2 F5.2 r.2 D5.2 r.2 B4.2 r.2`, { style: 'drive', harm: 1, drums: ['K.h.SS.hK.h.S.h.', 'K.h.SS.hK.K.S.h.', 'K.S.K.S.K.S.SSS.'], bass: ['R.R.8.R.5.5.3.5.', 'R.R.8.R.5.3.R.5.'] });
    add('m_beach', 112, { style: 'oom', drums: ['K..h.hS.K.h..hS.', 'K..h.hS.K.h.KhS.', 'K..h.hS.K.S.S.S.'], bass: ['R..5R...R..5R.3.', 'R..5R...8..5R...'] }, [[A], [B], [C], [A, 0, { harm: 1, cnt: ['..........5.3.1.', '................'] }]]);
  }
  { // Погоня за чемоданом: колёсики шестнадцатыми, светлый припев, кубарем по лестнице; ля минор
    const A = P('Am G F E Am Dm F E7', `A5.1 A5.1 E5.1 A5.1 C6.2 B5.2 A5.1 A5.1 E5.1 A5.1 D6.2 C6.2 | G5.1 G5.1 D5.1 G5.1 B5.2 A5.2 G5.1 G5.1 D5.1 G5.1 C6.2 B5.2 | F5.1 F5.1 C5.1 F5.1 A5.2 G5.2 F5.2 A5.2 C6.4 | B5.1 C6.1 B5.1 A5.1 G#5.2 r.2 E5.2 G#5.2 B5.4
      | E6.2 r.1 E6.1 C6.2 A5.2 E6.2 r.1 E6.1 C6.4 | F6.2 r.1 F6.1 D6.2 A5.2 F6.2 r.1 D6.1 A5.4 | A5.2 C6.2 F6.2 E6.2 D6.2 C6.2 A5.4 | G#5.1 A5.1 B5.1 D6.1 E6.4 r.2 E6.2 G#5.4`);
    const B = P('C G Am Em F C Dm E7', `G5.4 E5.2 G5.2 C6.4 r.2 B5.2 | D6.4 B5.2 G5.2 D5.4 r.4 | C6.4 A5.2 C6.2 E6.4 r.2 D6.2 | B5.4 G5.2 E5.2 B5.4 r.4
      | A5.2 C6.2 r.2 F6.4 E6.2 C6.4 | G5.2 C6.2 r.2 E6.4 D6.2 C6.4 | D6.1 D6.1 r.2 A5.1 A5.1 r.2 F5.2 A5.2 D6.4 | E6.1 E6.1 r.2 D6.1 D6.1 r.2 B5.2 G#5.2 E5.4`, { style: 'power', harm: 1, gtr: ['X..X..X.X..X..X.', 'X..X..X.X.X.x.x.'], drums: ['K.hSK.S.K.hSK.S.', 'K.hSK.S.KKhSK.Sh', 'K.S.K.S.K.S.SSSS'], bass: ['R..R..5.8..8..5.', 'R..R..5.8..5..3.'] });
    const C = P('Am Am Bb E7', 'E6.1 C6.1 A5.1 E5.1 C6.1 A5.1 E5.1 C5.1 A5.2 r.2 A4.2 r.2 | C5.1 E5.1 A5.1 C6.1 E5.1 A5.1 C6.1 E6.1 A6.2 r.6 | F6.1 D6.1 Bb5.1 F5.1 D6.1 Bb5.1 F5.1 D5.1 Bb5.2 r.2 Bb4.2 r.2 | G#4.1 B4.1 D5.1 E5.1 G#5.1 B5.1 D6.1 E6.1 r.2 E6.2 E6.2 r.2', { style: 'none', drums: ['K.h.K.h.K...S...', 'K.h.K.h.K.S.SSS.', 'K.h.K.h.K...S...', 'K.h.K.h.S...S.SS'], bass: ['R.......5...R...', 'R...R...8.......'] });
    add('m_chase', 164, { style: 'drive', drums: ['K.h.S.h.K.K.S.h.', 'K.h.S.hhK.K.S.h.', 'K.h.S.h.K.S.SSSS'], bass: ['R.R.8.R.R.R.8.5.', 'R.R.8.R.5.5.3.R.'] }, [[A], [B], [C], [low(A), 0, { harm: 1, drums: ['K.S.K.S.K.S.K.S.', 'K.S.K.S.K.S.KhSh', 'K.S.K.S.K.S.SSSS'] }]]);
  }
  { // Финальный концерт: 4 такта вступления, шесть куплетов по 8 и кода; в припеве главная тема. Мелодию играет игрок (lead)
    const I = P('Am Am F G', 'A4.2 A4.2 r.4 A4.2 C5.2 r.4 | A4.2 A4.2 r.4 D5.2 C5.2 r.4 | F4.2 F4.2 r.4 A4.2 C5.2 r.4 | G4.2 B4.2 D5.4 r.8', { style: 'power', gtr: ['X.....x.X...x...'], drums: ['K...h...K...h...', 'K...h...K...h.h.', 'K...S...S.S.SSSS'], bass: ['R.....R.5.......'] });
    const A = P('Am F C G Am F G E7', `E5.2 E5.1 E5.1 D5.2 C5.2 A4.4 r.4 | r.4 A4.2 C5.2 F5.4 E5.4 | G5.2 G5.1 G5.1 E5.2 D5.2 C5.4 r.4 | r.4 B4.2 D5.2 G5.6 r.2
      | E5.2 E5.1 E5.1 D5.2 C5.2 A4.4 r.4 | r.2 F5.2 E5.2 F5.2 A5.4 C6.4 | B5.4 A5.2 G5.2 D5.4 G5.4 | G#5.2 r.2 B5.2 r.2 E6.4 r.4`);
    const B = P('C G Am F C E7 F G', `G5.3 A5.3 E5.6 r.4 | G5.3 A5.3 D6.6 B5.4 | C6.2 C6.2 r.2 B5.2 A5.4 E5.4 | A5.2 A5.2 r.2 G5.2 F5.4 r.4
      | G5.3 A5.3 E5.6 r.4 | G#5.3 B5.3 E6.6 D6.4 | C6.2 A5.2 F5.4 A5.2 C6.2 F6.4 | D6.4 B5.2 D6.2 G6.4 r.4`, { style: 'power', gtr: ['X..X..X.x.x.X...', 'X..X..X...X.X.x.'], drums: ['K..KS.h.K.K.S.h.', 'K..KS.h.KhK.S.hh', 'K.h.S.K.K.S.SSSS'], bass: ['R..R..5.8..8..5.', 'R..R..5.8.5.3.R.'] });
    const V = P('Am C D F Am C Dm E7', `A5.2 A5.1 A5.1 G5.2 E5.2 C5.4 r.4 | r.4 E5.2 G5.2 C6.6 r.2 | F#5.2 F#5.1 F#5.1 A5.2 F#5.2 D5.4 r.4 | r.4 A5.2 C6.2 F6.4 C6.4
      | E5.2 E5.1 E5.1 D5.2 C5.2 A4.4 r.4 | G5.4 E5.2 G5.2 C6.4 r.4 | D6.2 C6.2 A5.4 F5.2 A5.2 D6.4 | E6.1 E6.1 r.2 E6.1 E6.1 r.2 B5.4 G#5.4`, { bass: ['R.RR8.R.R.RR5.3.', 'R.RR8.R.8.5.3.R.'], cnt: ['............1.5.', '1.5.............'] });
    const D = P('F G Em Am F G A7 A7', `A5.8 C6.8 | B5.8 D6.4 r.4 | B5.4 G5.4 E5.8 | r.4 E5.4 A5.4 C6.4
      | F6.8 E6.4 C6.4 | D6.8 B5.4 G5.4 | C#6.2 C#6.2 r.4 C#6.2 C#6.2 r.4 | E6.2 E6.2 r.4 E6.2 F#6.2 G6.4`, { style: 'arp', drums: ['K.......S.......', 'K.......S.....h.', 'K...S...K.S.SSSS'], bass: ['R.....5.8...5...', 'R.....5.3...5...'], cnt: ['....1.5.....3.5.', '....1.5.........'] });
    const K = P('C F G C', 'G5.3 A5.3 E5.6 r.4 | A5.2 C6.2 F6.4 E6.2 C6.2 A5.4 | B5.2 D6.2 G6.4 r.4 G5.4 | C6.8 r.8', { style: 'power', gtr: ['X..X..X.x.x.X...', 'X..X..X...X.X.x.', 'X...X...X.X.X.X.', 'X...............'], drums: ['K.KKS.K.K.KKS.hh', 'K.KKS.K.K.S.S.SS', 'K.KKS.K.K.KKS.hh', 'K...............'], bass: ['R..R..5.8..8..5.', 'R..R..5.8.5.3.R.', 'R.R.R.R.5.5.7.7.', 'R...............'] });
    add('m_gig', 144, { style: 'drive', drums: ['K.h.S.h.K.K.S.h.', 'K.h.S.hhK.K.S.h.', 'K.h.S.h.K.S.S.SS'], bass: ['R.RR..5.R.RR..7.', 'R.RR..5.8.5.3.R.'] }, [[I], [A], [B], [V], [B, 0, { cnt: ['................', '............5.1.'] }], [D], [B, 2, { cnt: ['............1.5.', '............5.1.'], drums: ['K.KKS.h.K.KKS.hh', 'K.KKS.hhK.KKS.hh', 'K.S.K.S.KSS.SSSS'] }], [K, 2]]);
    const g = Sound.SONGS.m_gig; g.lead = true; for (const b of g.bars) for (const e of b) if (e.cnt) e.auto = true; // второй голос всегда играет группа
  }

  { // Финал: главная тема вальяжно, с ленцой (мотив входит на шестнадцатую позже), соль мажор, потом на тон выше
    const A = P('G D Em C G B7 C Cm', `r.1 D5.2 E5.3 B4.6 r.2 G4.2 | r.1 D5.2 E5.3 A5.6 G5.2 F#5.2 | G5.3 E5.3 B4.4 r.2 E5.2 D5.2 | C5.3 E5.3 G5.4 r.2 E5.2 D5.2
      | r.1 D5.2 E5.3 B5.6 r.2 A5.1 G5.1 | r.1 F#5.2 A5.3 D#6.6 C6.2 B5.2 | E6.3 D6.1 C6.2 G5.4 r.2 E5.2 G5.2 | Eb6.3 D6.1 C6.2 G5.4 r.2 Eb5.2 G5.2`);
    const B = P('G Em Am D7 G E7 Am D7', `D6.2 r.1 B5.1 D6.2 G6.4 E6.2 D6.4 | B5.2 r.1 G5.1 B5.2 E6.4 D6.2 B5.4 | C6.2 r.1 A5.1 C6.2 E6.4 D6.2 C6.4 | A5.3 B5.1 C6.2 F#5.4 r.2 D5.2 F#5.2
      | D6.2 r.1 B5.1 D6.2 G6.4 F#6.2 G6.4 | G#5.3 B5.1 E6.2 D6.4 r.2 B5.2 G#5.2 | C6.3 D6.1 E6.2 C6.4 r.2 A5.2 C6.2 | D6.3 C6.1 A5.2 F#5.4 r.2 D5.2 E5.2`, { style: 'oom', harm: 1, drums: ['K..hS..hK.K.S..h', 'K..hS..hK.K.S.hh', 'K..hS.h.K.S.S.SS'], bass: ['R..R..5.8..5..3.', 'R..R..5.3..5..R.'] });
    const T = P('D Dm A D7', 'F#6.3 E6.1 D6.2 A5.4 r.2 F#5.2 A5.2 | F6.3 E6.1 D6.2 A5.4 r.2 F5.2 A5.2 | E6.3 C#6.3 A5.4 r.2 B5.2 C#6.2 | D6.3 C6.1 A5.2 F#5.4 r.6', { drums: ['K...h...S...h...', 'K...h...S.....h.', 'K...h...S.h.S.S.'], bass: ['R.....5.8...5...', 'R.....5.3...R...'], cnt: ['..........5=3=1=', '................'] });
    add('e_final', 104, { style: 'arp', drums: ['K..h..h.S..h..h.', 'K..h..K.S..h..h.', 'K..h..K.S..hS.S.'], bass: ['R.....5.R...5.3.', 'R.....5.8...5...'], cnt: ['............3.5.', '................'] }, [[A], [B], [A, 2, { harm: 1, cnt: null, style: 'oom', drums: ['K..hS.h.K.K.S.h.', 'K..hS.hKK.K.S.h.', 'K..hS.K.K.S.S.SS'], bass: ['R..R..5.8..5..3.', 'R..R..5.8..8..5.'] }], [T]]);
  }
  // --- Голоса и шутки: дополнение к Sound.sfx. audio.js общий с первой игрой и свои узлы не отдаёт, поэтому запоминаем контекст и две первые громкости (выход, музыка) в момент создания ---
  {
    let ac = null, out = null, bus = null, buf = null, W = {};
    for (const K of ['AudioContext', 'webkitAudioContext']) { const AC = window[K]; if (!AC) continue; window[K] = function (...a) { const x = new AC(...a), make = x.createGain, g = []; ac = x; window[K] = AC; x.createGain = () => { g.push(make.call(x)); if (g.length === 2) { [out, bus] = g; delete x.createGain; } return g[g.length - 1]; }; return x; }; }
    const freq = m => 440 * Math.pow(2, (m - 69) / 12), root = () => { const s = Sound.SONGS[Sound.name]; return s ? s.chords[Math.floor(Sound.beat() / 4) % s.chords.length].root : 57; };
    const wave = d => { if (W[d]) return W[d]; const im = new Float32Array(24); for (let i = 1; i < 24; i++) im[i] = 2 / (i * Math.PI) * Math.sin(Math.PI * i * d); return W[d] = ac.createPeriodicWave(new Float32Array(24), im); };
    // w: число — скважность пульса, строка — обычная волна
    const tone = (w, f, t, len, vol, f2, att = .003) => { const o = ac.createOscillator(), g = ac.createGain(); if (typeof w === 'number') o.setPeriodicWave(wave(w)); else o.type = w; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(g); g.connect(out); o.start(t); o.stop(t + len + .02); o.onended = () => g.disconnect(); };
    const noise = (t, len, vol, hp = 0, rate = 1) => { if (!buf) { buf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = buf.getChannelData(0); let v = 0; for (let i = 0; i < d.length; i++) { if (i % 3 === 0) v = Math.random() * 2 - 1; d[i] = v; } } const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; g.gain.value = 0; /* до начала тишина, иначе первый отсчёт щёлкает */ g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); if (hp) { const f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp; s.connect(f); f.connect(g); } else s.connect(g); g.connect(out); s.start(t, Math.random() * .5); s.stop(t + len); s.onended = () => g.disconnect(); };
    // Голос из битов: пила через два узких фильтра-форманты; слог = [начало, длина, F1, F2, тон1, тон2]
    const speak = (syl, vol = .5) => { const t = ac.currentTime + .02; for (const [a, l, f1, f2, p1, p2] of syl) for (const [f, v] of [[f1, 1], [f2, .55]]) { const o = ac.createOscillator(), b = ac.createBiquadFilter(), g = ac.createGain(), n = Math.max(2, Math.round(l / .05)); o.type = 'sawtooth'; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 7; for (let i = 0; i < n; i++) o.frequency.setValueAtTime(p1 + (p2 - p1) * i / (n - 1), t + a + l * i / n); g.gain.setValueAtTime(0, t + a); g.gain.linearRampToValueAtTime(vol * v, t + a + .015); g.gain.setValueAtTime(vol * v, t + a + l - .03); g.gain.linearRampToValueAtTime(0, t + a + l); o.connect(b); b.connect(g); g.connect(out); o.start(t + a); o.stop(t + a + l + .02); o.onended = () => g.disconnect(); } };
    const now = (w = 0) => ac.currentTime + Math.max(0, w);
    const fx = {
      chavo() { const t = now(.02); noise(t, .07, .22, 2500); speak([[.06, .13, 700, 1200, 165, 175], [.23, .72, 480, 850, 180, 290], [1.03, .12, 310, 700, 200, 190], [1.19, .13, 310, 700, 185, 175], [1.36, .3, 700, 1200, 170, 105]]); noise(t + 1.16, .03, .1, 0, .4); noise(t + 1.33, .03, .06, 0, .3); }, // «Чавооооо удумал!», 1,7 с
      pshik() { const t = now(); tone(.5, 1500, t, .02, .08); noise(t + .03, .34, .2, 5000, 1.6); noise(t + .12, .5, .07, 2500); [93, 97, 100].forEach((m, i) => tone('sine', freq(m), t + .28 + i * .06, .35, .06)); },
      cough(w = 0) { const t = now(w); for (const [d, v] of [[0, 1], [.19, .7]]) { noise(t + d, .09, .3 * v, 0, .45); tone('sawtooth', 190, t + d, .1, .12 * v, 95); } },
      ha() { const t = now(); for (let i = 0; i < 5; i++) noise(t + i * .13, .04, .06, 1500); speak([0, 1, 2, 3, 4].map(i => [.03 + i * .13, .08, 700, 1200, 230 - i * 14, 205 - i * 14]), .4); },
      awkward(k = 0) { const t = now(); // k — на сколько секунд дольше сверчать
        if (bus) { bus.gain.cancelScheduledValues(t); bus.gain.setTargetAtTime(0, t, .02); bus.gain.setTargetAtTime(.62, t + 2.4 + k, .12); } for (const d of [.5, .62, 1, 1.12, ...k ? [1.5, 1.62, 2, 2.12] : []]) for (let i = 0; i < 4; i++) { tone(.125, 4200, t + d + i * .026, .024, .12); tone('sine', 4200, t + d + i * .026, .024, .1); } fx.cough(1.45); noise(t + 2.1, .05, .16, 900); }, // неловкая тишина: музыка сама вернётся через 2,4 с
      baseHit() { const t = now(), r = root(); tone('triangle', freq(r - 12), t, .35, .35, 0, .01); tone(.125, freq(r + 7), t, .06, .06); },
      baseBoom() { const t = now(), r = root(); tone('sine', freq(r - 12), t, .9, .6, freq(r - 24)); tone('triangle', freq(r), t, .7, .3, freq(r - 12)); tone(.125, freq(r), t, .25, .1, freq(r - 12)); noise(t, .22, .22, 0, .2); },
      // Оркестр финального концерта; w — через сколько секунд прозвучать, чтобы попасть в долю
      box(w, hi) { const t = now(w); tone(.5, hi ? 420 : 260, t, .07, .1, hi ? 300 : 170); tone(.125, hi ? 1900 : 1250, t, .05, .04); noise(t, .05, .09, 1500); },
      ting(w) { const t = now(w); tone('sine', 3136, t, .7, .07); tone('sine', 4710, t, .45, .03); },
      typing(w) { const t = now(w); for (let i = 0; i < 3; i++) { noise(t + i * .052, .018, .09, 3200); tone(.5, 900 + i * 170, t + i * .052, .014, .03); } },
      shake(w, v = 1) { noise(now(w), .06, .08 * v, 7000, 1.5); },
      hey(w) { const t = now(w); speak([[Math.max(0, w || 0), .13, 520, 1850, 250, 210]], .16); noise(t, .05, .04, 2500); },
      // Приёмы Никиты (moves.js)
      mvBeat(i) { const t = now(); tone('sine', i === 2 ? 190 : 140, t, .13, .4, 48); noise(t + .1, .05, .1, 6000, 1.6); if (i > 1) noise(t, .09, .16, 1500); if (i === 3) [0, 4, 7, 12].forEach((d, k) => tone(.25, freq(root() + 12 + d), t + k * .035, .16, .06)); },
      mvClink(v) { const t = now(); [[2637, 0], [3520, .05], [2960, .11], ...v ? [] : [[3951, .16], [3136, .24]]].forEach(([f, d]) => { tone('sine', f, t + d, .28, v ? .05 : .11); tone('sine', f * 2.41, t + d, .1, v ? .02 : .045); }); if (!v) noise(t, .08, .2, 900); },
      mvSit() { const t = now(); tone('sine', 130, t, .16, .4, 60); tone(.25, 620, t + .05, .22, .08, 210); noise(t, .1, .12, 0, .4); },
      mvKnee() { const t = now(); for (const [d, v] of [[0, .3], [.03, .2], [.075, .34], [.12, .16]]) { noise(t + d, .022, v, 1800, .8); tone(.125, 210 + d * 900, t + d, .02, .1); } },
      mvBonk() { const t = now(); tone('sine', 520, t, .2, .4, 300); tone('sine', 790, t + .012, .15, .24, 480); noise(t, .03, .2, 700); tone('sine', 1047, t + .16, .5, .04); },
      mvTaxi() { const t = now(); tone(.5, 82, t, .1, .12, 104); tone(.25, 164, t + .07, .08, .05, 130); },
      mvShoe() { const t = now(); tone('triangle', 260, t, .24, .16, 900); noise(t, .16, .09, 2600); },
      mvSlap() { const t = now(); noise(t, .06, .4, 1100); tone(.25, 950, t, .09, .14, 320); tone('sine', 210, t, .12, .3, 110); },
      mvCork() { const t = now(); tone('sine', 420, t, .07, .34, 1100); noise(t + .02, .05, .16, 900); tone('sine', 700, t + .22, .05, .07, 520); tone('sine', 760, t + .31, .05, .07, 560); },
      gong(w) { const t = now(w); [98, 147, 233, 311, 466].forEach((f, i) => tone('triangle', f, t, 2.6 - i * .3, .22 - i * .035, f * .985)); noise(t, .8, .1, 1200, .7); },
    };
    for (const k in fx) { const f = fx[k]; Sound.sfx[k] = (...a) => { if (ac && out && ac.state === 'running') f(...a); }; }

    // --- Кино: карточки героев и титр «НИКИТА 2». Движку первой игры таких голосов не хватает, поэтому здесь свой оркестр и свой планировщик.
    // Для движка e_heroes и e_film — песни из пустых тактов: от него нужны только часы (Sound.beat) и аккорды. Ноты записаны обычными P(), играет их функция из CINE ---
    const CINE = {}; let F = null, pace = 1, faked = false, hall = null; // F — звучащая тема: { C, start (время первого такта), n (следующая шестнадцатая), lv (сколько слоёв), g и входы near, far, str, choir }
    const cine = (name, play, o = {}) => { const s = Sound.SONGS[name]; CINE[name] = { bpm: s.bpm, chords: s.chords, bars: s.bars, play, n0: 0, vol: 1, top: 1, ...o }; s.bars = s.bars.map(() => [{ t: 0, n: null, l: 16, ch: false }]); };
    const gain = (v, ...to) => { const g = ac.createGain(); g.gain.value = v; for (const q of to) g.connect(q); return g; }, filter = (type, f, q = .7) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
    // Большой зал: затухающий шум, верх гаснет раньше низа
    const echo = () => { if (!hall) { const n = Math.floor(ac.sampleRate * 2.6); hall = ac.createBuffer(2, n, ac.sampleRate); for (let k = 0; k < 2; k++) { const d = hall.getChannelData(k); let v = 0; for (let i = Math.floor(ac.sampleRate * .014); i < n; i++) { const u = i / n; v += (Math.random() * 2 - 1 - v) * (.55 - .45 * Math.sqrt(u)); d[i] = v * Math.exp(-5.2 * u); } } } const c = ac.createConvolver(); c.buffer = hall; return c; };
    // Мягкий потолок: пики барабанов не вылетают за единицу, а низ получает обертоны, слышные на маленьких динамиках. vol — напор до потолка, top — громкость после
    const SOFT = new Float32Array(1025).map((_, i) => Math.tanh((i / 512 - 1) * 1.6) / 1.6);
    const enter = (name, start) => {
      const C = CINE[name], cap = ac.createWaveShaper(), end = gain(C.top, bus), g = gain(C.vol, cap), hl = echo(), wet = gain(.5, hl), far = gain(.85, g, wet), near = gain(1, g), str = filter('lowpass', 3800), mouth = gain(1); cap.curve = SOFT; cap.oversample = '2x'; const lid = C.door ? filter('lowpass', 18000) : null; if (lid) { cap.connect(lid); lid.connect(end); } else cap.connect(end); hl.connect(g); str.connect(far);
      for (const [f, q, v] of [[640, 4, 1], [1080, 5, .8], [2650, 7, .35]]) { const b = filter('bandpass', f, q); mouth.connect(b); b.connect(gain(v, far)); } // хор поёт «а»
      const vib = ac.createOscillator(), vg = gain(9); vib.frequency.value = 5.3; vib.connect(vg); vib.start(); F = { name, C, start, off: ac.currentTime, v: pace, seen: [], n: 0, lv: 1, next: null, sec: C.sec, from: 0, cue: null, lid, g, end, near, far, str, choir: mouth, vib: vg, lfo: vib };
    };
    const leave = (t, tc) => { const f = F; F = null; if (!f) return; f.end.gain.setTargetAtTime(0, t, tc); f.lfo.stop(t + tc * 9); f.lfo.onended = () => { f.g.disconnect(); f.end.disconnect(); }; };
    // Голос с огибающей. w — скважность пульса или обычная волна; lp — фильтр [начало, вершина, конец]; sus — сколько громкости остаётся к концу; bend — уход высоты в полутонах
    const note = (w, m, t, len, vol, { att = .012, rel = .09, lp, q = .8, det = 0, to = F.far, bend = 0, sus = .8, vib = 0 } = {}) => {
      const o = ac.createOscillator(), g = ac.createGain(), e = t + len, a = Math.min(att, len * .8), V = F.vib; if (typeof w === 'number') o.setPeriodicWave(wave(w)); else o.type = w; o.frequency.setValueAtTime(freq(m), t); if (bend) o.frequency.exponentialRampToValueAtTime(freq(m + bend), e + rel); o.detune.value = det; if (vib) V.connect(o.detune);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.linearRampToValueAtTime(vol * sus, e); g.gain.linearRampToValueAtTime(0, e + rel); let x = o;
      if (lp) { const b = filter('lowpass', lp[0], q); b.frequency.setValueAtTime(lp[0], t); b.frequency.exponentialRampToValueAtTime(lp[1], t + a * 1.3); b.frequency.exponentialRampToValueAtTime(lp[2], e + rel); o.connect(b); x = b; }
      x.connect(g); g.connect(to); o.start(t); o.stop(e + rel + .02); o.onended = () => { if (vib) try { V.disconnect(o.detune); } catch (z) { /* уже отключён */ } g.disconnect(); };
    };
    const thump = (w, f, f2, t, drop, len, vol, to = F.far) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = w; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + drop); g.gain.value = 0; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g); g.connect(to); o.start(t); o.stop(t + len + .02); o.onended = () => g.disconnect(); };
    // Шум: up — нарастает к концу (вдох, свист), иначе гаснет; band — от какой частоты к какой ползёт полоса
    const dust = (t, len, vol, { type = 'highpass', band = [900, 900], q = .8, rate = 1, up = 0, to = F.far } = {}) => {
      if (!buf) noise(t, .01, .0001); const s = ac.createBufferSource(), b = filter(type, band[0], q), g = ac.createGain(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; b.frequency.setValueAtTime(band[0], t); b.frequency.exponentialRampToValueAtTime(band[1], t + len);
      if (up) { g.gain.setValueAtTime(vol * .02, t); g.gain.exponentialRampToValueAtTime(vol, t + len); g.gain.linearRampToValueAtTime(0, t + len + .02); } else { g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); } g.gain.value = 0; s.connect(b); b.connect(g); g.connect(to); s.start(t, Math.random() * .5); s.stop(t + len + .03); s.onended = () => g.disconnect();
    };
    // Инструменты. Низ всегда удвоен серединой (200–900 Гц), иначе на ноутбуке его не слышно
    const taiko = (t, v = 1) => { thump('sine', 165, 58, t, .1, .5, .75 * v); thump('triangle', 390, 150, t, .07, .2, .42 * v); dust(t, .09, .3 * v, { type: 'lowpass', band: [900, 300], rate: .5 }); },
      rim = (t, v = 1) => { thump('triangle', 520, 330, t, .04, .1, .22 * v); dust(t, .05, .12 * v, { band: [1800, 1800] }); },
      snare = (t, v = 1) => { dust(t, .13, .3 * v, { band: [1500, 1500] }); thump('triangle', 260, 170, t, .05, .09, .2 * v); },
      timp = (m, t, v = 1) => { thump('triangle', freq(m) * 1.09, freq(m), t, .06, .95, .42 * v); thump('sine', freq(m + 12) * 1.05, freq(m + 12), t, .05, .5, .25 * v); note(.25, m + 19, t, .06, .05 * v, { rel: .12 }); },
      crash = (t, v = 1, len = 2.4) => { dust(t, len, .26 * v, { band: [3200, 5200] }); dust(t, len * .4, .1 * v, { type: 'bandpass', band: [2400, 1600], q: .6 }); },
      choir = (ns, t, len, v = 1) => ns.forEach((m, i) => note('sawtooth', m, t, len, .15 * v, { att: .16, rel: .4, to: F.choir, vib: 1, det: i % 2 ? 7 : -7, sus: 1 })),
      horn = (m, t, len, v = 1) => { note(.5, m, t, len, .15 * v, { att: .045, rel: .14, lp: [300, 1150, 650], det: -5, vib: 1 }); note('triangle', m, t, len, .2 * v, { att: .03, rel: .14 }); },
      brass = (m, t, len, v = 1) => { note(.25, m, t, len, .13 * v, { att: .035, rel: .12, lp: [600, 4600, 2000], det: -7, vib: 1 }); note('sawtooth', m, t, len, .1 * v, { att: .05, rel: .12, lp: [400, 2600, 1100], det: 7 }); },
      bell = (m, t, len, v = 1) => { note(.125, m, t, len, .07 * v, { sus: .25, rel: .3 }); note('triangle', m + 12, t, len * .7, .06 * v, { sus: .1, rel: .3 }); note(.125, m, t + .25, len * .7, .025 * v, { sus: .2, rel: .3 }); },
      bow = (m, t, len, v) => { note('sawtooth', m, t, len, v, { att: .006, rel: .04, sus: .35, to: F.str, det: -6 }); note(.25, m, t, len, v * .7, { att: .006, rel: .04, sus: .35, to: F.str, det: 6 }); },
      // Браам: октавы и квинта через один фильтр-пасть, который распахивается и закрывается
      braam = (m, t, len, v = 1) => { for (const [w, d, a, det] of [['sawtooth', 0, .16, -7], ['sawtooth', 12, .2, 8], [.25, 12, .16, -9], ['sawtooth', 19, .1, 5], [.5, 24, .11, -4], [.25, 31, .04, 6]]) note(w, m + d, t, len, a * v, { att: .05, rel: .5, lp: [160, 1700, 260], q: 1.6, det, sus: .7, bend: -.25 }); note('sine', m + 12, t, len * .8, .12 * v, { rel: .4 }); };
    const rise = (t, len, v = 1) => { dust(t, len, .22 * v, { type: 'bandpass', band: [350, 6500], q: 1.6, up: 1 }); };
    const HIGH = c => c.notes.map(m => { while (m > 68) m -= 12; while (m < 57) m += 12; return m; }).sort((a, b) => a - b), LOW = c => { let m = c.root; while (m > 37) m -= 12; return m; }, MID = c => { let m = c.root; while (m > 54) m -= 12; while (m < 43) m += 12; return m; };
    const under = (m, c) => { let h = m - 3; while (!c.notes.some(q => (q - h) % 12 === 0)) h--; return h; }; // вторая труба: ближайшая нота аккорда снизу
    const STR = { r: 0, R: 0, 5: 7, 8: 12 }, saw16 = (pat, k, c, t, st, v) => { const p = pat[k]; if (p === '.') return; bow(MID(c) + (p === '3' ? c.notes[1] - c.notes[0] + 12 : STR[p]), t, st * .8, (p === 'r' ? .05 : .1) * v); };

    { // Карточки героев: ре минор, 120, круг 16 тактов (32 с). Слои: 1 струнные, валторна, браам; 2 барабаны и медь; 3 хор; 4 скрипки; 5 дробь, вторая труба и октава
      const A = P('Dm Dm Bb C Gm Dm Bb A', 'D4.3 E4.3 A4.10 | A4.3 G4.3 F4.10 | F4.3 G4.3 D5.10 | D5.3 C5.3 G4.10 | Bb4.6 A4.2 G4.4 D5.4 | F5.6 E5.2 D5.4 A4.4 | Bb4.3 C5.3 D5.6 F5.4 | E5.12 C#5.4');
      const B = P('F C Gm Dm Bb F Gm A', 'A4.8 C5.4 F5.4 | E5.10 D5.2 C5.4 | D5.6 Bb4.2 G4.4 D5.4 | F5.3 E5.3 D5.10 | D5.4 F5.4 Bb5.6 A5.2 | A5.6 G5.2 F5.4 C5.4 | Bb5.3 A5.3 G5.4 D5.6 | E5.6 F5.2 E5.4 C#5.4');
      add('e_heroes', 120, { style: 'none', drums: ['................'] }, [[A], [B]]);
      const T1 = ['X.......x.....x.', 'X.....x.X.......'], T2 = ['X..X..x.X.x..xx.', 'X..X..X.x.X.xx.x', 'X..x..X.x.x.X.x.', 'X.x.X.x.XxxxXxXx'], RIM = ['..r..r....r..r..', '..r..r..r...r.r.'];
      cine('e_heroes', ({ bar, k, pass, t, st, lv, c, ev }) => {
        const b2 = bar >= 8, low = LOW(c), odd = pass % 2, end = bar % 8 === 7;
        if (!k && bar % 4 === 0) braam(low, t, st * (bar % 8 ? 9 : 20), bar % 8 ? .5 : .8); if (!k && bar % 8 === 0) { crash(t, lv > 1 ? .8 : .5); taiko(t, .9); }
        if (!k) note(.25, low + 12, t, st * 14, .1, { att: .06, lp: [180, 520, 240], rel: .2 }); if (k === 8 && lv > 1) note(.25, low + 19, t, st * 6, .07, { att: .03, lp: [200, 600, 260] });
        saw16(b2 ? ['Rr8r5r8rRr8r3r8r', 'Rr8r5r3r8r5rRr5r'][bar & 1] : ['Rrr5rr8rRrr5rr3r', 'Rrr5rr8rRr3r8r5r'][bar + odd & 1], k, c, t, st, lv > 3 ? .85 : 1);
        const d = (lv > 1 ? T2 : T1)[lv > 1 ? bar % 4 : bar & 1][k]; if (d === 'X') taiko(t, .72); if (d === 'x') taiko(t, .36); if (lv > 1) { if (RIM[bar & 1][k] === 'r') rim(t, .7); if (k === 0) timp(low + 12, t, .7); if (k === 14 && bar & 1) timp(low < 31 ? low + 19 : low + 7, t, .55); }
        if (lv > 2 && !k) choir(HIGH(c), t, st * 15, lv > 4 ? .8 : .7);
        if (lv > 3 && (b2 || k % 2 === 0)) { const q = HIGH(c), s = [q[0], q[1], q[2], q[0] + 12, q[2], q[1]][(b2 ? bar * 16 + k : bar * 8 + k / 2) % 6] + 12; bow(s, t, st * .8, .055); }
        if (lv > 4) { const s = (end ? 'S.s.S.s.SssSSSSS' : bar & 1 ? '....S..s..s.S.ss' : '....S.......S.s.')[k]; if (s === 'S') snare(t, 1); if (s === 's') snare(t, .5); }
        if (end && k === 8) rise(t, st * 8, lv > 1 ? .8 : .5);
        for (const e of ev) if (e.t === k && e.n) { const l = e.l * st * .93; if (odd && !b2) { bell(e.n + 12, t, l, 1); horn(e.n - 12, t, l, .5); } else horn(e.n, t, l, lv > 1 ? .75 : 1); if (lv > 1 && !(odd && !b2 && lv < 4)) brass(e.n, t, l, .75); if (lv > 4) { brass(under(e.n, c), t, l, .45); note(.125, e.n + 12, t, l, .06, { vib: 1 }); } }
      }, { vol: .5, top: 1 });
    }
    { // Титр, 150: шесть тактов забега вверх из ре минора (последние две доли пусто), девять тактов названия в ре мажоре. Удар — первая доля седьмого такта, подзаголовок — восьмого, точка — четырнадцатого.
      // В названии главная тема игры вдвое шире: 5-6-3 | 5-6-2', а в конце 5-6-8, как в последнем такте меню
      const R = P('Dm F Gm Bb C A', 'r.16 | A4.3 C5.3 F5.6 r.4 | Bb4.3 D5.3 G5.6 r.4 | D5.3 F5.3 Bb5.6 r.4 | E5.3 G5.3 C6.2 E5.3 G5.3 C6.2 | C#6.3 C#6.3 E6.2 r.8');
      const L = P('D D Bm G A Bb C D D', "r.16 | A4.6 B4.6 F#4.20 | r.16 | A4.6 B4.6 E5.20 | r.16 | F5.8 D5.4 F5.4 | G5.8 E5.4 G5.4 | A5.3 B5.3 D6.26 | r.16");
      add('e_film', 150, { style: 'none', drums: ['................'] }, [[R], [L]]); const G = ['X.xxX.x.X.xxX.x.', 'X.xxX.x.X.xxX.xx', 'X.xxX.xxX.xxX.xx', 'X.xxXxxxX.xxXxxx', 'X.X.X.X.X.XxXxXx', 'X..X..X.........'];
      const play = ({ bar, k, t, st, c, ev }) => {
        const low = LOW(c);
        if (bar < 6) { // забег
          const u = bar / 5, hush = bar === 5 && k >= 8; if (!hush) saw16(bar === 5 ? 'R..R..R.........' : bar > 2 ? 'RrR5rR8rR3rR8r5r' : 'RrrRrr5rRrrRrr8r', k, c, t, st, .8 + u * .4);
          const d = G[bar][k]; if (d === 'X') taiko(t, .5 + u * .4); if (d === 'x') taiko(t, .22 + u * .2); if (bar > 1 && bar < 5 && (bar === 4 || k % 4 === 0 && k % 8 || bar === 3 && k > 11)) snare(t, .3 + (bar === 4 ? k / 16 * .5 : .2));
          if (!bar && !k) { F.g.gain.setValueAtTime(F.C.vol * .6, t); F.g.gain.linearRampToValueAtTime(F.C.vol, t + st * 72); braam(low, t, st * 12, 1); crash(t, 1); } // забег начинается тише и всё время прибавляет if (bar && bar < 5 && !k) { note(.25, low + 12, t, st * 15, .12, { att: .04, lp: [200, 700 + bar * 200, 400] }); timp(low + 12, t, .7); } if (bar > 1 && bar < 5 && !k) choir(HIGH(c).map(m => m + (bar > 3 ? 12 : 0)), t, st * 15, .5 + u * .3);
          if (bar === 3 && !k) { rise(t, st * 39, 1.1); note('sine', 69, t, st * 38, .05, { att: st * 34, rel: .03, sus: 1, bend: 24, to: F.near }); } // свист через три такта, обрывается перед вдохом
          if (bar === 5 && 'X..X..X.'[k] === 'X') { braam(low, t, st * 1.6, .55); brass(HIGH(c)[1], t, st * 1.6, .7); snare(t, .8); } if (bar === 5 && k === 12) { dust(t, st * 4 - .03, .13, { type: 'bandpass', band: [500, 3800], q: 1.1, up: 1 }); }
          for (const e of ev) if (e.t === k && e.n) { const l = e.l * st * .9; brass(e.n, t, l, .8 + u * .25); if (bar > 1) brass(under(e.n, c), t, l, .5); }
          return;
        }
        const b = bar - 6, hit = !k && (b === 0 || b === 1 || b === 7);
        if (hit) { // удар: браам, большой барабан дважды, провал баса, тарелка, хор и медь аккордом
          const v = [1.25, .8, 0, 0, 0, 0, 0, 1.15][b], long = b === 1 ? 14 : b ? 22 : 15; braam(26, t, st * long, v); taiko(t, 1.3 * v); thump('sine', 120, 31, t, .9, 1.7, .7 * v); thump('triangle', 240, 62, t, .5, .9, .4 * v); dust(t, .5, .4 * v, { type: 'lowpass', band: [2400, 200], rate: .7 }); timp(38, t, v); crash(t, 1.3 * v, b === 1 ? 2.2 : 4);
          choir(b === 7 ? [62, 66, 69, 74] : [62, 66, 69], t, st * long, 1.05 * v); for (const m of [50, 57, 62, 66]) brass(m, t, st * (b ? long : 12), .5 * v);
        } else if (!k && b < 7) { note(.25, low + 12, t, st * 15, .14, { att: .03, lp: [200, 900, 400], rel: .15 }); timp(low + 12, t, .8); taiko(t, .9); choir(HIGH(c), t, st * 15, .85); if (b === 5) crash(t, .8); for (const m of HIGH(c)) horn(m, t, st * 14, .3); }
        if (!b) { if (k === 8 || k === 12 || k === 14) timp(38, t, .3 + k / 60); if (k === 12) rise(t, st * 4, .5); return; } // хвост первого удара, литавры зовут второй
        if (b < 7) { // марш вполовину медленнее
          const d = ['X.....x.X...x.x.', 'X.....x.X.x.x.xx'][b & 1][k]; if (k && d !== '.') taiko(t, d === 'X' ? .75 : .4); if (k === 8 || b > 4 && k > 7) snare(t, k === 8 ? .9 : .35 + k / 40); saw16(b > 4 ? 'Rr8r5r8r3r8r5r8r' : 'R.8.5.8.3.8.5.8.', k, c, t, st * (b > 4 ? 1 : 1.7), .8);
          if (k % 2 === 0) { const q = HIGH(c); bow([q[0], q[1], q[2], q[0] + 12][(k >> 1) % 4] + 12, t, st * 1.5, .03); } if (b === 6 && k === 8) rise(t, st * 8, .9);
          if ((b === 2 || b === 4) && k >= 8 && k % 2 === 0 && k < 14) bell([c.notes[0], c.notes[1], c.notes[2]][(k - 8) / 2] + (b === 4 ? 12 : 12), t, st * (k === 12 ? 4 : 2), 1.2);
        } else if (b === 7) { if (k === 3) taiko(t, .6); if (k === 6) { taiko(t, 1); timp(38, t, .9); crash(t, .8, 3); } if (k === 12) timp(38, t, .3); } else if (!k) timp(38, t, .25);
        for (const e of ev) if (e.t === k && e.n) { const l = Math.min(e.l, 22) * st * .95, last = b === 7 && k === 6, o = last ? { rel: 1 } : {}; brass(e.n, t, l, 1.05); horn(e.n - 12, t, l, .8); note(.125, e.n + (b < 5 ? 12 : 0), t, l, .05, { vib: 1, ...o }); if (b > 4) brass(under(e.n, c), t, l, .55); }
      };
      cine('e_film', play, { once: 1, vol: .6, top: 1.35 }); // e_film2 — тот же титр с последней доли вдоха: его включает нажатие во время забега
      Sound.add('e_film2', { bpm: 150, style: 'none', drums: ['................'], ch: 'D D Bm G A Bb C D D D', mel: Array(10).fill('r.16') }); names.push('e_film2'); CINE.e_film2 = { ...CINE.e_film, n0: 23 * 4 };
    }

    // --- Заставка до карточек: крыша (e_party, фа мажор) и дом (e_down9, e_down5, e_down1, e_forgot, e_after, e_rest). Одна мелодия на всё интро, главная тема игры 5-6-3 | 5-6-2':
    // на крыше её горланят гости, на лестнице она крадётся, хромает и кряхтит, но всегда в мажоре, и чем ближе бутылки, тем выше тональность и больше оркестр (фа, соль, ля, ре). Минора и пустых кусков в спуске нет нарочно: заказчику они показались заунывными.
    // Жалобы — шутки оркестра: остановка или «плюх», и сразу обратно в ритм. Туш у ворот обрывается на полуслове, 5-6-8 (точку) ставит только титр e_film.
    // Песня из разделов: Sound.mark(раздел, когда) — 'beat' с ближайшей доли, 'cut' сразу и обрывая звучащее. В функцию приходят sec (раздел) и s (шестнадцатая от его начала).
    // Sound.sting(имя, n) — разовый звук в кадр поверх песни. Что и в каком кадре звучит, записано в intro.js, поле mus у сцен ---
    const chordOf = q => { const r = 48 + pc(q), m = q.endsWith('m'); return { root: r, notes: [0, m ? 3 : 4, 7, ...(q.endsWith('7') ? [10] : [])].map(i => r + i) }; };
    const score = (ch, mel) => { const C = ch.split(' ').map(chordOf), B = mel.split('|').map(b => { let t = 0; return b.trim().split(/\s+/).map(e => { const [n, l] = e.split('.'), q = { t, n: n === 'r' ? null : pc(n) + 12 * (+n.slice(-1) + 1), l: +l }; t += q.l; return q; }); }); if (C.length !== B.length) throw new Error('аккорды и такты: ' + ch); return { chords: C, bars: B, len: C.length }; };
    const part = (S, s, loop = 1) => { const i = s >> 4, k = s % 16; return !loop && i >= S.len ? { c: S.chords[0], ev: [], k, bar: i } : { c: S.chords[i % S.len], ev: S.bars[i % S.len].filter(e => e.t === k && e.n), k, bar: i % S.len, pass: Math.floor(i / S.len) }; };
    const pizz = (m, t, v = 1, bend = 0) => { note('triangle', m, t, .05, .34 * v, { att: .003, rel: .26, sus: .6, bend }); note(.25, m, t, .04, .2 * v, { att: .003, rel: .15, lp: [2600, 2200, 700], bend }); dust(t, .02, .05 * v, { band: [2500, 2500] }); },
      fagot = (m, t, len, v = 1, bend = 0) => { note(.25, m, t, len, .2 * v, { att: .03, rel: .09, lp: [450, 1900, 900], q: 3, bend, vib: 1 }); note('sawtooth', m, t, len, .07 * v, { att: .03, rel: .09, lp: [300, 900, 500], bend, det: 5 }); },
      tuba = (m, t, len, v = 1, bend = 0) => { note('triangle', m, t, len, .17 * v, { att: .015, rel: .07, bend }); note(.25, m, t, len, .16 * v, { att: .02, rel: .07, lp: [350, 1500, 500], q: 1.5, bend }); note('triangle', m + 12, t, len, .08 * v, { att: .015, rel: .07, bend }); },
      trom = (m, t, len, v = 1, bend = 0) => { note('sawtooth', m, t, len, .14 * v, { att: .04, rel: .12, lp: [350, 1900, 700], bend, vib: 1 }); note(.25, m, t, len, .09 * v, { att: .04, rel: .12, lp: [400, 2400, 800], bend, det: -8 }); },
      garm = (ns, t, len, v = 1, bend = 0) => { for (const m of ns) { note(.5, m, t, len, .042 * v, { att: .02, rel: .06, det: -10, bend }); note(.25, m, t, len, .042 * v, { att: .02, rel: .06, det: 10, bend }); } }, // гармошка: пары язычков нарочно расстроены
      sax = (m, t, len, v = 1, bend = 0) => { note(.25, m, t, len, .14 * v, { att: .02, rel: .07, lp: [700, 3600, 1500], q: 2, vib: 1, bend }); note('sawtooth', m, t, len, .06 * v, { att: .03, rel: .07, lp: [600, 2600, 1200], det: 9, bend }); },
      whis = (m, t, len, v = 1, bend = 0) => note('sine', m, t, len, .11 * v, { att: .03, rel: .08, vib: 1, bend }),
      clar = (m, t, len, v = 1, bend = 0) => { note(.5, m, t, len, .2 * v, { att: .014, rel: .06, lp: [700, 2900, 1500], q: 1.2, bend }); note('sine', m, t, len, .12 * v, { att: .014, rel: .06, bend }); }, // кларнет
      xyl = (m, t, v = 1) => { note('triangle', m, t, .02, .3 * v, { att: .002, rel: .15, sus: .6 }); note('sine', m + 19, t, .01, .1 * v, { att: .002, rel: .05 }); }, // ксилофон
      bass = (m, t, v = 1) => { note('triangle', m, t, .1, .29 * v, { att: .005, rel: .12, sus: .6 }); note(.25, m, t, .08, .19 * v, { att: .004, rel: .11, lp: [1900, 1300, 400] }); note('triangle', m + 12, t, .06, .12 * v, { att: .004, rel: .1 }); }, // контрабас щипком
      wah = (m, t, len, v = 1) => { note('sawtooth', m, t, len, .19 * v, { att: .03, rel: .07, lp: [500, 3000, 800], q: 4, vib: 1 }); note(.125, m, t, len, .13 * v, { att: .03, rel: .07, lp: [600, 3600, 900], q: 3 }); }, // труба с сурдиной
      strum = (ns, t, v = 1) => ns.forEach((m, i) => note(.25, m, t + i * .016, .08, .18 * v, { att: .002, rel: .22, sus: .5, lp: [3600, 2000, 600] })), // гитара
      snap = (t, v = 1) => { dust(t, .05, 1 * v, { type: 'bandpass', band: [2500, 1900], q: 2.4 }); thump('sine', 1650, 1050, t, .015, .035, .2 * v); }, // щелчок пальцами
      brush = (t, v = 1) => dust(t, .07, .19 * v, { band: [4200, 6500], to: F.near }), // щётка по тарелке
      kick = (t, v = 1) => { thump('sine', 145, 50, t, .08, .26, .5 * v, F.near); thump('triangle', 310, 110, t, .05, .1, .25 * v, F.near); },
      hat = (t, v = 1) => dust(t, .045, .12 * v, { band: [7000, 7000], to: F.near }),
      clap = (t, v = 1) => { for (const [d, l] of [[0, .02], [.012, .02], [.026, .14]]) dust(t + d, l, .3 * v, { type: 'bandpass', band: [1500, 1200], q: 1.1 }); },
      gang = (t, v = 1, m = 57, l = .13) => { for (const [d, a] of [[0, 1], [-5, .7], [7, .6]]) note('sawtooth', m + d, t, l, .2 * v * a, { att: .02, rel: .08, to: F.choir, bend: -2.5, det: d * 3 }); dust(t, .08, .07 * v, { type: 'bandpass', band: [2200, 1400] }); }, // «хей!» всей компанией
      sing = (m, t, len, v = 1) => { for (const [d, a, z] of [[0, 1, -14], [0, .8, 13], [-12, .8, 5]]) note('sawtooth', m + d, t, len, .15 * v * a, { att: .04, rel: .09, to: F.choir, vib: 1, det: z }); }; // гости поют вразнобой

    { // Крыша: разбитной шаффл, 124. A — мотив у саксофона, гости отвечают «хей!»; B — гости поют сами
      const A = P('F C7 Dm Bb F D7 Gm C7', 'C5.4 D5.2 A4.6 r.4 | C5.4 D5.2 G5.6 r.4 | A5.2 G5.2 F5.4 D5.2 F5.2 A4.4 | Bb4.2 D5.2 F5.4 r.8 | C5.4 D5.2 A4.6 r.2 C5.2 | D5.4 E5.2 F#5.6 r.4 | G5.2 A5.2 Bb5.4 A5.2 G5.2 D5.4 | E5.4 G5.2 C5.6 r.4');
      const B = P('Bb C F Dm Bb A7 Gm C7', 'D5.2 D5.2 D5.2 F5.2 D5.4 Bb4.4 | E5.2 E5.2 E5.2 G5.2 E5.4 C5.4 | F5.2 F5.2 A5.2 F5.2 C5.4 r.4 | D5.2 F5.2 A5.4 F5.2 D5.2 r.4 | D5.2 D5.2 D5.2 F5.2 Bb5.4 A5.4 | G5.4 E5.4 C#5.4 r.4 | Bb5.2 A5.2 G5.4 D5.4 G5.4 | C5.2 D5.2 E5.2 G5.2 Bb5.2 r.6');
      add('e_party', 124, { style: 'none', drums: ['................'] }, [[A], [B]]);
      const SW = [0, .33, .667, .4], DEG = { 1: 0, 5: 7, 6: 9, 8: 12, 7: 10 }, WALK = ['13568653', '11815653', '13561567'], HEY = [3, 7, 11, 15];
      const SAD = score('Fm Fm C7 C7 Bbm Fm C7 Fm', 'C5.6 Db5.6 Ab4.4 | Ab4.12 r.4 | C5.6 Db5.6 G5.4 | G5.8 E5.4 r.4 | F5.6 Db5.6 Bb4.4 | C5.6 Ab4.10 | Bb4.6 G4.6 E4.4 | F4.12 r.4');
      const CALM = score('F Gm Am Bb C7 C7', 'C5.4 D5.2 F5.6 r.4 | D5.4 E5.2 G5.6 r.4 | E5.4 F5.2 A5.6 r.4 | F5.4 G5.2 Bb5.6 r.4 | G5.2 A5.2 Bb5.2 A5.2 G5.2 A5.2 Bb5.4 | G5.2 A5.2 Bb5.2 C6.2 Bb5.2 A5.2 G5.4');
      const TAUNT = score('F C7 F C7', 'C5.4 D5.2 A4.2 r.2 A4.2 A4.4 | C5.4 D5.2 G5.2 r.2 G5.2 G5.4 | A5.4 G5.2 F5.2 r.2 D5.2 F5.4 | E5.4 D5.2 C5.2 r.2 C5.2 C5.4');
      // Вся вечеринка; o: v — сила, lead — кто ведёт, thin — без баса и барабанов в полную силу
      const band = (s, t, st, S, { v = 1, lead = '', loop = 1 } = {}) => {
        const { c, ev, k, bar, pass } = part(S, s, loop), T = t + SW[k % 4] * st, b2 = lead ? lead === 'гости' : bar >= 8, end = bar % 8 === 7, brk = end && b2 && k > 9, r = c.root - 12; // brk — все замолчали, «хей!»
        if (!brk) {
          if (k % 2 === 0) { const d = WALK[bar % 4 === 3 ? 2 : bar & 1][k >> 1], m = d === '3' ? c.notes[1] - c.root : DEG[d] === 10 && c.notes.length < 4 ? 9 : DEG[d]; tuba(r + m, T, st * 1.35, (k % 4 ? .62 : .85) * v); }
          if (k % 8 === 0 || k === 14 && bar & 1) kick(T, v); if (k % 8 === 4) { clap(T, .9 * v); snare(T, .3 * v); } if (k % 2 === 0) hat(T, (k % 4 ? 1 : .55) * v); if (end && k > 11) snare(T, .45 * v);
          if (k % 4 === 2) garm(HIGH(c), T, st * .9, 1.1 * v);
        }
        if (!b2 && HEY.includes(bar) && (k === 8 || k === 12)) gang(T, v, k === 8 ? 57 : 60); if (brk && (k === 10 || k === 12)) { gang(T, 1.1 * v, 60, .16); clap(T, v); kick(T, v); }
        for (const e of ev) { const l = e.l * st * .82, z = Math.sin(s * 1.7) * .012; if (b2) { sing(e.n, T, l, 1.3 * v); sax(under(e.n, c), T, l * .8, .45 * v); } else if (pass & 1) { garm([e.n, e.n + 12], T, l, 1.8 * v); whis(e.n + 12, T + .01, l, .7 * v); } else { sax(e.n, T + z, l, 1.25 * v); if (e.l >= 4) trom(under(e.n, c) - 12, T, l, .45 * v); } }
        if (end && !b2 && k === 12) trom(48, T, st * 3.4, .8 * v, 5); // тромбон подъезжает ко второй части
      };
      const FULL = () => CINE.e_party.all;
      cine('e_party', ({ sec, s, t, st }) => {
        const k = s % 16, bar = s >> 4, T = t + SW[k % 4] * st, beat = s % 4 === 0, q = s >> 2;
        if (sec === 'party') band(s, t, st, FULL());
        else if (sec === 'toast') { // «Ну, на ход ноги!»: музыканты встали, все хлопают и ждут, бас карабкается по полутонам
          if (beat) { clap(T, .55 + Math.min(.4, q * .05)); tuba(36 + Math.min(q, 11), T, st * 1.6, .8); if (q & 1) gang(T, .75 + Math.min(.35, q * .03), 55 + Math.min(q >> 1, 5)); } if (s > 8) snare(T, Math.min(.4, .08 + s * .006) * (beat ? 1 : .6));
        } else if (sec === 'deflate') { // розовый ленивец дотанцовывает под игрушечный остаток мелодии, у того садится завод
          if (!s) [[.3, 72, 0], [.46, 74, -.3], [.64, 69, -.6], [.85, 72, -1.2], [1.12, 74, -4]].forEach(([d, m, b], i) => { note(.125, m - i * .25, t + d, .1 + i * .035, .16, { sus: .4, rel: .1, bend: b }); note('triangle', m + 12 - i * .25, t + d, .08 + i * .03, .1, { sus: .3, rel: .1, bend: b }); pizz(41 - i * .4, t + d, .6, b); });
        } else if (sec === 'sad') { // последняя бутылка: та же мелодия в фа миноре, гармошка плачет
          const { c, ev } = part(SAD, s); if (k === 0) { tuba(LOW(c) + (LOW(c) < 34 ? 12 : 0), t, st * 5, .75); } if (k === 8) garm(HIGH(c), t, st * 5, .6, -.3); for (const e of ev) { garm([e.n], t, e.l * st * .95, 2.6, e.l > 8 ? -.7 : 0); whis(e.n + 12, t, e.l * st * .9, .45, e.l > 8 ? -.7 : 0); }
        } else if (sec === 'kut') { if (!s) { gang(t, 1.1, 60, .2); crash(t, .5, 1.2); } band(s, t, st, FULL(), { lead: bar % 16 < 8 ? 'саксофон' : 'гости', v: .95 }); } // «Нужно продолжать кутёж!»: с места в полный разгул
        else if (sec === 'debt') { // Борис вспомнил про ипотеку: орган, часы и блеющий тромбон
          const Q = [['Fm', 60], ['Bbm', 61], ['Db', 61], ['C7', 58]][bar % 4], c = chordOf(Q[0]); if (beat) rim(t, q & 1 ? .35 : .6); if (!k) { for (const m of HIGH(c)) { note(.5, m, t, st * 15, .06, { att: .05, rel: .2, det: -4 }); note(.25, m - 12, t, st * 15, .04, { att: .05, rel: .2, det: 5 }); } tuba(LOW(c) + (LOW(c) < 34 ? 12 : 0), t, st * 6, .7); } if (k === 6) trom(Q[1], t, st * 3, .9); if (k === 10) trom(Q[1] - 1, t, st * 5, .9, -1);
        } else if (sec === 'calm') { // «Спокойно!»: каждый такт ступенью выше, вот-вот грянет; дальше круг из двух последних тактов. Грянут сверчки
          const S = s < 96 ? s : 64 + s % 32, { c, ev, bar: b } = part(CALM, S), u = Math.min(1, s / 80); if (k % 2 === 0) bow(MID(c) + (k % 8 === 6 ? 12 : 0), T, st * 1.2, .09 + u * .04); if (beat) { kick(T, .5 + u * .4); tuba(c.root - 12, T, st * 2, .5 + u * .3); } if (b > 0 && (k % 4 === 2 || b > 3)) snare(T, .2 + u * .4); if (!k) choir(HIGH(c), t, st * 14, .3 + u * .5);
          for (const e of ev) { brass(e.n, T, e.l * st * .85, .75 + u * .25); if (b > 1) brass(under(e.n, c), T, e.l * st * .85, .5); } if (b === 3 && k === 8) rise(t, st * 8, .7);
        } else if (sec === 'down') { // «…спускаться вниз, а потом… подниматься вверх!»: вступает через секунду после начала реплики; пиццикато сбегает по ступеням, лезет назад и на последней срывается
          const D = [65, 64, 62, 60, 58, 57, 55, 53], i = k >> 1; if (k % 2 === 0) { if (bar % 2 === 0) pizz(D[i], T, 1.1); else if (i < 7) pizz(D[7 - i], T, .7 + i * .08); else fagot(64, T, st * 2, .9, -9); } if (bar % 2 === 0 && k === 14) fagot(53, T, st * 2, .8); if (beat) rim(T, .25);
        } else if (sec === 'wave') { // «Мы тебе отсюда помашем»: развалились в креслах, свистят
          const { c, ev } = part(TAUNT, s); if (k % 8 === 0) tuba(c.root - 12 + (k ? 7 : 0), T, st * 3, .8); if (k % 8 === 4) { garm(HIGH(c), T, st * 2, .9); hat(T, .7); } for (const e of ev) whis(e.n + 12, T, e.l * st * .9, 1.15, e.l === 6 ? -.4 : 0);
        } else if (sec === 'taunt') { band(s, t, st, TAUNT, { lead: 'гости', v: .95 }); if (k === 8 || k === 11) kick(t, .5); } // гости уже снова поют, теперь дразнятся
        else if (sec === 'chavo') { // после крика никто не дышит: гул, литавра-сердце, скрипки дрожат
          if (!s) { braam(29, t, 1.5, 1.1); for (const m of [53, 56, 59, 62, 65]) brass(m, t, .9, .62); choir([65, 68, 71], t, 1.5, 1.1); timp(41, t, 1.1); taiko(t, 1); crash(t, 1, 3); } if (s > 12) { if (k === 0) timp(41, t, .5); if (k === 2) timp(41, t, .3); if (s % 2 === 0) bow(s & 2 ? 68 : 71, t, st * 1.8, .035); if (k === 8 && bar & 1) pizz(41, t, .6); if (k === 12 && bar & 1) pizz(42, t, .6); }
        } else if (sec === 'bye') { band(s, t, st, FULL(), { v: .85, lead: 'гости' }); if (beat) rim(t, .5); } // провожают с песней
      }, { vol: .72, top: .9, sec: 'party', stage: 1, door: 1, tail: .25 }); CINE.e_party.all = { chords: CINE.e_party.chords, bars: CINE.e_party.bars, len: 16 };
    }

    { // Дом: спуск — это комедия на цыпочках. Главная тема всюду в мажоре, с каждым этажом тональность выше, а оркестр больше: 9-й фа (контрабас, щелчки пальцами, кларнет), 5-й соль (+ туба «ум-па», ксилофон, гармошка),
      // 1-й ля (+ щётки, труба с сурдиной, тромбон), ворота и ещё восемнадцать этажей ре (вся ватага). Ноты ложатся на шаги Никиты: темп выведен из скорости картинки, skew — сколько ждать до s = 0, с.
      // s — шестнадцатые; swing — насколько запаздывает нечётная. lock: песня идёт за кадром сцены (Sound.follow), поэтому шаги и удары вместе и на медленной машине
      const tact = (name, bpm, n, play, o) => { Sound.add(name, { bpm, style: 'none', drums: ['................'], ch: Array(n).fill('D').join(' '), mel: Array(n).fill('r.16') }); names.push(name); cine(name, play, { vol: .62, top: 1, once: 1, stage: 1, lock: 1, ...o }); }, sk = f => f / 60 - .08, swing = (s, t, st, k = .33) => s & 1 ? t + st * k : t;
      // Мелодия с шестнадцатой s0; гармония — аккорд на каждые q шестнадцатых
      const line = (s0, str) => { let s = s0; return str.split(' ').map(e => { const [n, l] = e.split('.'), z = { s, l: +l, n: n === 'r' ? null : pc(n) + 12 * (+n.slice(-1) + 1) }; s += z.l; return z; }).filter(e => e.n); }, sung = (L, s, f) => { for (const e of L) if (e.s === s) f(e.n, e.l); }, harm = (str, q) => { const C = str.split(' ').map(chordOf); return s => C[Math.min(C.length - 1, Math.floor(s / q))]; };

      const M9 = line(4, 'C5.2 D5.2 A4.4 r.2 A4.1 C5.1 C5.2 D5.2 G5.5 r.1 Bb5.1 A5.1 G5.1 E5.1 D5.1 E5.1 F5.2 r.2 A5.1 Ab5.1 G5.1 Gb5.1 F5.3 r.1 C#5.1 D5.4'), B9 = [41, 45, 48, 50, 53, 50, 48, 45, 48, 52, 43, 45, 46, 48, 43, 40, 41, 0, 48, 0, 41, 0, 45, 0, 50];
      tact('e_down9', 60 * 60 / 24.444, 4, ({ s, t, st }) => { // девятый: на цыпочках, контрабас на каждый шаг, щелчки пальцами, хитрый кларнет; ксилофон подсказывает ответ
        const T = swing(s, t, st); if (s % 2 === 0 && B9[s >> 1]) bass(B9[s >> 1], t, s % 4 ? .85 : 1); if (s % 8 === 4) snap(t, 1); if (s % 2 || s % 8 === 0) brush(T, s % 2 ? .6 : .9);
        sung(M9, s, (n, l) => { clar(n, T, l * st * .72, 1.1); if (s >= 20) xyl(n + 12, T, .6); });
      }, { skew: sk(12.2), top: .68 });

      const M5 = line(8, 'D5.2 E5.2 B4.3 r.1 D5.2 E5.2 A5.4 F#5.1 G5.1 A5.1 C6.1 B5.2 A5.1 F#5.1 G5.2 r.2 B4.1 D5.1 E5.1 G5.1 D5.2 r.2 G5.1 r.2 G#5.1 B5.1'), F5 = line(12, 'G#3.1 B3.1 D4.2 r.4 C#4.1 E4.1 G4.2 r.8 G3.1 r.1 D4.1 r.9 G3.2'), H5 = harm('G E7 A7 D7 G G E7', 8), B5 = [43, 38, 40, 47, 45, 40, 38, 45, 43, 47, 38, 43, 44];
      tact('e_down5', 132, 4, ({ s, t, st }) => { // пятый: колено хрустнуло — и польке это только на пользу: туба на прыжок, гармошка на вторую ногу, кларнет с ксилофоном поют, фагот передразнивает
        const T = swing(s, t, st); if (s % 4 === 0) { tuba(B5[s >> 2], t, st * 1.5, 1.15); bass(B5[s >> 2], t, .6); if (s % 8) snap(t, 1.1); else kick(t, .6); } if (s % 4 === 2 && s < 46) { garm(HIGH(H5(s)), t, st * .9, 1.9); rim(t, .35); } if (s % 2) brush(T, .7);
        sung(M5, s, (n, l) => { clar(n, T, l * st * .75, 1); xyl(n + 12, T, .85); }); sung(F5, s, (n, l) => fagot(n, T, l * st * .8, 1));
      }, { skew: sk(0), top: .66 });

      // Первый: шаг — целая доля, 170 в минуту. Последние шаги к воротам идут вдвое чаще: at зовёт f точно в кадр q
      const STEP1 = 60 / 170.526 / 2, F1 = 11.7, at = (s, t, q, f) => { const d = (q - F1) / 60 - s * STEP1; if (d >= 0 && d < STEP1) f(t + d); }, H1 = harm('A F#7 B7 E7', 8);
      const M1 = line(8, 'E5.2 F#5.2 C#5.4 E5.2 F#5.2 B5.4 G#5.1 A5.1 B5.1 D6.1 B5.1 G#5.1'), T1 = line(4, 'C#4.1 E4.1 A3.2 r.4 A#3.1 C#4.1 E4.2 r.4 D#4.1 F#4.1 A4.2 E4.1 r.2 D4.2'), B1 = [45, 49, 52, 54, 42, 46, 49, 52, 47, 51, 54, 52, 40, 44, 47], G1 = [40, 42, 44, 45, 47, 49, 50, 51, 52, 40], S1 = [0, 0, 76, 78, 73, 0, 76, 78, 83, 80];
      tact('e_down1', 60 * 60 / 42.222, 4, ({ s, t, st }) => { // первый: спину скрутило, а оркестр только разошёлся: свинг, труба с сурдиной, тромбон поддакивает. На «почему должен» все встали, потом тема на цыпочках добегает до ворот
        const T = swing(s, t, st); if (s < 30) { const c = H1(s); if (s % 2 === 0) { bass(B1[s >> 1], t, 1.05); brush(t, .9); } if (s % 4 === 2) { snap(t, 1); snare(t, .3); } if (s % 4 === 0) kick(t, .6); if (s % 4 === 3) brush(T, 1); if (s % 8 === 0 || s % 8 === 3) garm(HIGH(c), T, st * .7, 1.8);
          sung(M1, s, (n, l) => { wah(n, T, l * st * .8, 1.15); if (s > 15) { clar(n, T, l * st * .75, .6); xyl(n + 12, T, .6); } }); sung(T1, s, (n, l) => trom(n, T, l * st * .8, .8, l > 1 ? 1 : 0)); }
        for (let i = 0; i < 10; i++) at(s, t, 400.7 + i * 12, q => { bass(G1[i], q, .8 + i * .03); if (i & 1) snap(q, .8); brush(q + .1, .5 + i * .05); if (S1[i]) { clar(S1[i], q, .14, .8); xyl(S1[i] + 12, q, .6); } });
        at(s, t, 514, q => { bass(45, q, 1.1); tuba(45, q, .16, 1); xyl(93, q, .8); clar(81, q, .16, .9); snap(q, 1); }); for (const i of [0, 1, 2]) at(s, t, 526 + i * 5, q => snare(q, .25 + i * .1));
      }, { skew: sk(F1), top: .68 });

      const BR = line(0, 'A4.1 A4.1 A4.2 B4.3'), M0 = line(18, 'F#4.1 G4.1 A4.2 B4.2 F#4.3 r.1 A4.1 B4.1 C#5.1 D5.1'), U0 = line(56, 'A5.2 B5.2 F#5.4 A5.1 B5.1 A5.1 B5.1 C#6.1 B5.1 C#6.1'), B0 = { 0: 38, 2: 45, 4: 43, 16: 38, 20: 45, 24: 47, 28: 45, 44: 38, 48: 43, 52: 45 }, UP = [38, 40, 42, 44, 45, 47, 49, 52], CH0 = { 44: [50, 57, 62, 66], 48: [43, 55, 59, 62, 67], 52: [45, 52, 57, 61, 67] };
      tact('e_forgot', 60 * 60 / 28, 5, ({ s, t, st }) => { // дошёл! Туш обрывается на полуслове (5-6-…): гитара наверху. Пауза, «ну-ка вспоминаем» под щелчки, «Нееееет!», издалека отвечает сама гитара, и хромая полька лезет обратно. 7 кадров в шестнадцатой, шаг наверх каждые две
        const T = swing(s, t, st, s < 8 ? 0 : .33), up = s >= 56; if (B0[s]) { bass(B0[s], t, 1); if (s < 8) tuba(B0[s], t, st * 1.6, 1); } if (s < 7) snare(t, .2 + s * .06); sung(BR, s, (n, l) => { brass(n, t, l * st * .8, 1.3); brass(n - (n > 69 ? 4 : 3), t, l * st * .8, .8); whis(n + 12, t, l * st * .8, .8); });
        if (s >= 16 && s < 32) { if (s % 8 === 4) snap(t, 1.1); if (s % 2) brush(T, .7); sung(M0, s, (n, l) => { clar(n, T, l * st * .75, 1.2); fagot(n - 12, T, l * st * .75, .7); }); if (s > 28) snare(T, .1 + (s - 28) * .1); }
        if (CH0[s]) strum(CH0[s], t, 1.2); if (CH0[s - 3]) strum(CH0[s - 3].slice(1), T, .8); if (s === 46 || s === 50 || s === 54) snap(t, 1);
        if (up) { const i = (s - 56) >> 1, c = chordOf(s < 64 ? 'D' : 'A7'); if (s % 2 === 0) { tuba(UP[i] || 50, t, st * 1.2, .9 + i * .03); bass(UP[i] || 50, t, .6); if (i & 1) snap(t, 1); else kick(t, .6); } else garm(HIGH(c), T, st * .5, 1.3); if (s > 63) snare(T, .1 + (s - 63) * .05); sung(U0, s, (n, l) => { clar(n, T, l * st * .8, 1); xyl(n + 12, T, .8); }); }
      }, { skew: sk(0), top: .68 });

      const MA = line(4, 'A5.2 B5.2 F#5.4 A5.2 B5.2 E6.4 D6.1 C#6.1 B5.1 A5.1 B5.2 G5.1 E5.1 A5.1 B5.1 A5.1 F#5.1 D5.2 E5.1 F#5.1 r.12 F#5.1 E5.1 D#5.1 r.1 D5.1'), TA = line(8, 'D4.1 F#4.1 A3.2 r.4 E4.1 G4.1 C#4.2 G4.2 r.2 E4.2 C#4.2'), HA = harm('D D D A7 A7 G A7 D D D D A7 D', 4), GO = [69, 71, 66, 69, 71, 76, 69, 71, 74, 78, 81];
      tact('e_after', 60 * 60 / 32, 4, ({ s, t, st }) => { // ещё восемнадцать этажей: играет вся ватага, парадный шаг каждые две шестнадцатые; на обратном пути (кадр 224) в аккомпанемент входит гитара. Борис проносится с той же темой галопом
        const T = swing(s, t, st, .2), c = HA(s), goat = s >= 36 && s < 47; if (s < 4) { snare(t, .3 + s * .12); return; }
        if (goat) { const i = s - 36, u = 1 - Math.abs(i - 5) / 7, z = i < 6 ? .3 : -.3; for (const d of [0, .5]) { whis(GO[i] + 12 + z, t + d * st, st * .32, 1.3 * u + .3); xyl(GO[i] + z, t + d * st, .8 * u + .2); } for (const d of [0, .33, .5]) rim(t + d * st, .6 * u + .2); tuba(i & 1 ? 45 : 38, t, st * .5, .7 * u + .4); if (s % 4 === 0) kick(t, .7); if (s % 4 === 2) snap(t, 1); return; }
        if (s < 48) { if (s % 4 === 0) { const r = LOW(c) + (LOW(c) < 34 ? 12 : 0); tuba(s % 8 ? r : r + 7 > 47 ? r - 5 : r + 7, t, st * 1.6, 1.05); bass(r, t, .7); kick(t, .9); } if (s % 4 === 2) { if (s < 28) garm(HIGH(c), t, st * .9, 2); else strum([c.root, ...HIGH(c)], t, 1.2); clap(t, .8); snare(t, .4); } hat(T, s % 2 ? .7 : 1); if (s % 2) snare(T, .12); }
        sung(MA, s, (n, l) => { const q = l * st * .8; sax(n, T, q, 1.4); if (s < 28) brass(under(n, c), T, q, .9); clar(n, T, q, .7); xyl(n + 12, T, .7); }); sung(TA, s, (n, l) => trom(n, T, l * st * .8, .75, l > 1 ? 1 : 0)); if (s === 48 || s === 52) { const m = s === 48 ? 45 : 38; tuba(m, t, st * 1.4, 1.1); bass(m, t, 1); kick(t, .8); }
      }, { skew: sk(0), top: .69 });

      // Отдых и чужие в гараже: 120, как у карточек. От шороха за воротами и до конца сцены музыка стоит на доминанте ля и разрешается только первым ударом e_heroes
      const LZ = line(0, 'A4.2 B4.2 F#4.4 A4.2 B4.2 E5.4'), SN = { 0: 45, 3: 45, 6: 49, 8: 50, 10: 51, 11: 52, 14: 43 }, SQ = [line(2, 'A4.1 B4.1 F#4.2 r.6 G4.1 A4.1'), line(2, 'A4.1 B4.1 C#5.2 r.6 E5.1 G5.1')], MN = line(6, 'A3.3 B3.3 F#3.4 A3.3 B3.3 E4.6');
      tact('e_rest', 120, 4, ({ sec, s, t, st }) => {
        const k = s % 16, T = swing(s, t, st); if (sec === 'lazy') { if (k % 4 === 0) bass([38, 45, 33, 45][k >> 2], t, .9); if (k % 8 === 4) snap(t, 1); if (s % 2) brush(T, .6); sung(LZ, s, (n, l) => { whis(n + 12, T, l * st * .85, 1.5); clar(n, T, l * st * .8, .6); }); } // уселся, доволен, насвистывает
        else if (sec === 'sneak') { // «А кто там разговаривает?!»: сыщик на цыпочках; с каждым тактом громче
          const u = Math.min(1, s / 24); if (SN[k]) { bass(SN[k], T, .9 + u * .2); if (s > 15) fagot(SN[k], T, st * .8, .5 + u * .3); } if (k % 8 === 4) snap(t, 1.1); if (s % 2 === 0 || k % 4 === 3) brush(T, .6 + u * .5); if (s % 2 === 0) bow(s & 2 ? 64 : 67, t, st * 1.6, .02 + u * .035); sung(SQ[s >> 4 & 1], k, (n, l) => { clar(n, T, l * st * .8, 1); if (s > 15) xyl(n + 12, T, .6); });
        } else if (sec === 'gang') CINE.e_party.gang(s, t, st);
        else if (sec === 'mine') { // «Это МОИ бутылки!»: хозяин шагает к своим бутылкам, тема в низкой меди лезет вверх
          const u = Math.min(1, s / 28); if (s % 2 === 0) bow(45 + (s % 8 === 6 ? 12 : 0), t, st * 1.2, .09 + u * .04); if (s % 4 === 0) { taiko(t, .45 + u * .3); tuba(s % 8 ? 40 : 45, t, st * 1.6, .7); } if (s % 4 === 2) { snare(t, .3 + u * .3); hat(t, 1); } sung(MN, s, (n, l) => { trom(n, t, l * st * .9, 1); brass(n + 12, t, l * st * .9, .6); });
        }
      }, { once: 0, sec: 'mute', vol: .55, lock: 0, top: .92 });
      const TIN = (s, t, st) => { const { c, ev, k } = part(CINE.e_party.all, s), T = t + [0, .33, .667, .4][k % 4] * st; if (k % 8 === 0) { tuba(c.root - 12, T, st * 2, 1); kick(T, .7); } if (k % 8 === 4) { garm(HIGH(c), T, st * 1.6, 1.8); clap(T, .8); } if (k % 4 === 2) xyl(HIGH(c)[(s >> 2) % 3] + 36, T, .5); for (const e of ev) garm([e.n, under(e.n, c)], T, e.l * st * .85, 2.8); if (s === 8 || s === 24) gang(T, 1, 53); }; CINE.e_party.gang = TIN; // чужие гуляют под нашу же песню, на дрянной гармошке, притопывают и чокаются бутылками
    }

    // Разовые звуки в кадр. n — номер по порядку
    const STING = {
      glug: (t, n) => { tuba(41 + n * 3, t, .22, 1.1, 9); garm([65 + n, 69 + n, 72 + n], t + .1, .3, 1.3 + n * .2); kick(t, .6); },
      drip: t => { note('sine', 88, t, .6, .1, { bend: -20, sus: 1, rel: .05, att: .05 }); }, // капля летит
      plink: t => { pizz(77, t, 1.1); pizz(77, t + .18, .4); pizz(77, t + .36, .16); },
      empty: t => { [[0, 53, .2, 0], [.26, 52, .2, 0], [.52, 48, .8, -2]].forEach(([d, m, l, b]) => { trom(m, t + d, l, 1, b); trom(m + 3 + (m === 48 ? 1 : 0), t + d, l, .6, b); }); }, // «ПУСТО!»
      huh: t => { [53, 57, 60, 65, 69].forEach((m, i) => pizz(m, t + i * .05, .8)); snare(t + .27, .5); for (let i = 0; i < 6; i++) snare(t + .3 + i * .05, .15 + i * .07); },
      look: (t, n) => pizz([53, 56, 59, 62, 65][n], t, 1), what: t => fagot(47, t, .3, .9, 4),
      lift: t => { bell(72, t, .3, 1.9); note(.125, 72, t + .3, .4, .09, { bend: -12, sus: .5 }); tuba(41, t + .62, .1, .8, -5); }, // лифт: динь — и сдох
      knee: t => { for (let i = 0; i < 4; i++) rim(t + i * .022, .9); trom(50, t + .05, .16, 1.3, 9); trom(59, t + .22, .28, 1.3, -14); note('sawtooth', 86, t + .05, .3, .05, { bend: -12, lp: [2000, 5000, 1200], vib: 1 }); tuba(43, t + .52, .12, 1.2, -7); kick(t + .52, .8); }, // «ОХ, КОЛЕНО»: хруст, тромбон взвыл и съехал, плюх
      back: t => { for (let i = 0; i < 7; i++) rim(t + i * i * .009, .9 - i * .07); note('sawtooth', 69, t + .06, .5, .11, { lp: [600, 1900, 400], q: 5, bend: -17, sus: .9 }); trom(57, t + .06, .48, 1, -12); taiko(t, .6); tuba(45, t + .6, .12, 1.1, -7); snap(t + .6, 1); }, // спина: скрип сверху донизу, плюх
      why: t => { [[0, 64, .1], [.14, 66, .1], [.28, 68, .1]].forEach(([d, m, l]) => { wah(m, t + d, l, 1.3); fagot(m - 12, t + d, l, 1); }); sax(71, t + .43, .42, 1.3, 3); trom(59, t + .43, .42, .9, 3); }, // «А я почему должен?!»: вопрос лезет вверх и повисает
      fail: t => { trom(71, t + .02, .34, 1.1, -19); brass(71, t + .02, .06, .8); note('sine', 95, t + .02, .34, .06, { bend: -24 }); tuba(38, t + .42, .14, 1.3, -7); taiko(t + .42, .6); rim(t + .56, .6); rim(t + .64, .35); }, // туш поскользнулся на последней ноте: съехал, плюх
      noo: t => { for (const m of [61, 64, 67, 70]) brass(m, t, .22, .75); taiko(t, 1); timp(45, t, .9); crash(t, .45, 1); trom(57, t + .1, .16, 1.2, 10); trom(67, t + .27, .5, 1.3, -22); whis(91, t + .27, .5, .9, -22); tuba(38, t + .84, .14, 1.2, -7); kick(t + .84, .8); }, // «Нееееет!»: удар, тромбон взлетел и рухнул
      last: (t, n) => { const m = [38, 33, 38][n]; tuba(m + (m < 34 ? 12 : 0), t, .16, 1.1); bass(m + 12, t, .7); fagot([66, 64, 62][n] - 12, t, .14, 1); garm([57, 62, 66], t + .22, .09, 1.5 - n * .2); snap(t + .22, .8); }, // три последних шага: «ум-па» выдыхается
      sit: t => { tuba(38, t, .2, 1.3, -7); taiko(t, .6); garm([57, 62, 66], t + .08, .55, 1.5, -1); hat(t + .08, 1.5); xyl(86, t + .7, .6); }, // плюхнулся, гармошка выдохнула
      jerk: (t, n) => { const c = [[57, 61, 64], [58, 62, 65], [59, 63, 66], [60, 64, 67], [61, 65, 68], [62, 66, 69], [57, 61, 64], [61, 64, 69], [64, 69, 73]][n]; for (const m of c) brass(m, t, .11, .7); trom(c[0] - 14, t, .13, 1.1, 2); timp(45, t, .6); kick(t, .7); clap(t + .15, .8); garm(c, t + .15, .07, 1.4); }, // «раз-взяли!»: рывок ворот и хлопок, каждый выше; 6–8 — чужие закрываются обратно
      sip: (t, n) => tuba(45 + n * 2, t, .16, .9, 7), light: t => { bell(77, t, .4, 1.6); bell(81, t + .07, .4, 1.4); },
      mine: t => { braam(33, t, .9, .8); for (const m of [57, 61, 64, 69]) brass(m, t, .5, .75); timp(45, t, 1.1); taiko(t, 1); crash(t, .7, 1.8); },
      swell: (t, n) => { rise(t, n - .02, 1.1); for (let i = 0; i < 24; i++) { const d = i / 24; timp(45, t + d * n, .12 + d * .45); snare(t + d * n, .06 + d * .4); } for (const m of [57, 61, 64, 67]) note('sawtooth', m, t, n - .04, .09, { att: n * .85, rel: .03, sus: 1, lp: [300, 3000, 2600] }); }, // дрожь на доминанте перед карточками
    };
    Sound.sting = (id, n = 0) => { if (F && F.C.stage && ac.state === 'running') STING[id](ac.currentTime + .01, n); };
    Sound.mark = (sec, how = 'beat') => {
      if (!F || !F.C.sec || ac.state !== 'running' || (F.cue ? F.cue[0] : F.sec) === sec) return; if (sec !== 'mute') wake();
      if (how === 'cut') { const { name, start, n } = F; leave(ac.currentTime, .02); enter(name, start); F.n = F.from = n; F.sec = sec; return; }
      F.cue = [sec, F.n ? Math.ceil(F.n / 4) * 4 : 0]; if (!F.n) { F.sec = sec; F.cue = null; }
    };
    // Вечеринка за дверью: срез верхов до hz за время tc, v — громкость
    Sound.muffle = (hz, v = 1, tc = .03) => { if (!F || !F.lid || ac.state !== 'running') return; const t = ac.currentTime; F.lid.frequency.setTargetAtTime(hz, t, tc); F.end.gain.setTargetAtTime(F.C.top * v, t, tc); };
    const wake = () => { bus.gain.cancelScheduledValues(ac.currentTime); bus.gain.setTargetAtTime(.62, ac.currentTime, .02); }; // сверчков прервали нажатием — музыку вернуть сразу

    // Планировщик: те же часы, что у движка, но видит на 0,16 с вперёд. est() — когда песня началась по часам движка (после сна вкладки он их сдвигает)
    Sound.ahead = () => ac && ac.state === 'running' ? Math.min(.12, ac.outputLatency || ac.baseLatency || 0) + Sound.lag : 0; // задержка колонок, с
    const est = () => { if (faked) return null; const L = Sound.ahead(), b = Sound.beat(); return b > 0 ? ac.currentTime - L - b * 60 / Sound.bpm : null; };
    // Когда звучит шестнадцатая n. Песня с lock живёт по кадрам сцены: off — когда был кадр 0, v — скорость картинки (1 — успевает за часами, меньше — машина медленная)
    const when = n => { const g = (F.C.skew || 0) + n * 15 / F.C.bpm; return F.C.lock ? F.off + (g + .08) / F.v : F.start + g; };
    // Кадр сцены f нарисован: по последней полусекунде видно, с какой скоростью идёт картинка; ноты вперёд ставятся по ней же
    Sound.follow = f => {
      if (!F || !F.C.lock || ac.state !== 'running') return; const t = ac.currentTime, g = f / 60, H = F.seen, z = H[H.length - 1]; if (z && t - z[0] > .3) H.length = 0; H.push([t, g]); while (t - H[0][0] > .5) H.shift();
      const w = t - H[0][0]; if (w > .2) { const v = clamp((g - H[0][1]) / w, .3, 1); pace = v > .96 ? 1 : v; } const off = H.reduce((a, [x, y]) => a + x - y / pace, 0) / H.length; if (pace !== F.v || Math.abs(off - F.off) > .02) { F.v = pace; F.off = off; }
    };
    setInterval(() => {
      if (!ac || !bus || ac.state !== 'running') return; const name = Sound.name; if (F && F.name !== name) leave(ac.currentTime, .1); if (!CINE[name]) return;
      const s0 = est(), now = ac.currentTime; if (!F) { if (s0 === null) return; enter(name, s0); F.n = Math.max(0, Math.ceil((now - s0) * F.C.bpm / 15)); } else if (s0 !== null && Math.abs(s0 - F.start) > .012) { F.off += s0 - F.start; F.start = s0; F.seen.length = 0; if (!F.C.lock) F.n = Math.max(0, Math.ceil((now - s0) * F.C.bpm / 15)); }
      const { C } = F, st = 15 / C.bpm / (C.lock ? F.v : 1), len = C.bars.length;
      while (when(F.n) < now + .16) { const t = when(F.n), n = F.n++ + C.n0, i = n >> 4; if (F.next && F.n > F.next[1]) { F.lv = F.next[0]; F.next = null; } if (F.cue && n >= F.cue[1]) { F.sec = F.cue[0]; F.from = n; F.cue = null; } if (t < now - .05 || C.once && i >= len) continue; C.play({ bar: i % len, k: n % 16, pass: Math.floor(i / len), t: Math.max(t, now), st, lv: F.lv, sec: F.sec, s: n - F.from, c: C.chords[i % len], ev: C.bars[i % len] }); }
    }, 25);
    const play0 = Sound.play, fake0 = Sound.setFake; Sound.setFake = f => { faked = !!f; fake0(f); };
    Sound.play = (name, again) => { if (Sound.name === name && !again) return; play0(name, again); if (!ac || !bus || ac.state !== 'running') return; const t = ac.currentTime + .08; if (F) leave(t, CINE[name] ? F.C.tail || .06 : name === 'hush' ? .6 : .1); if (CINE[name]) { if (CINE[name].stage) wake(); enter(name, t); } }; // под тихую сцену хвост последнего удара дозвучивает
    // Смена карточки: слоёв становится lv с ближайшей доли, и в неё же бьёт удар; до неё — короткий свист. lv = 0 — только свист (дальше вступит титр со своим ударом)
    Sound.hero = lv => {
      if (!F || F.name !== 'e_heroes' || ac.state !== 'running') return; const now = ac.currentTime, bt = Math.floor(Sound.beat()) + 1, t = clamp(F.start + bt * 60 / F.C.bpm, now, now + .6); if (t - now > .08) rise(now, t - now - .01, .7); if (!lv) return;
      F.next = [lv, bt * 4]; const c = F.C.chords[(bt >> 2) % 16], q = HIGH(c); braam(LOW(c), t, .75, .55 + lv * .04); taiko(t, 1); crash(t, .7, 1.6); for (const m of [q[lv % 3], q[(lv + 1) % 3]]) brass(m + (lv > 3 ? 12 : 0), t, .5, .6);
    };
  }
  return names;
})();
