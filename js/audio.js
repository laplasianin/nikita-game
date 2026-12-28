// Чиптюн-движок на WebAudio: два пульса, треугольник, шум и гитара. Ритм музыки — часы всей игры.
const Sound = (() => {
  let ac, dist, out, filt, lfoGain, musicBus, noiseBuf, waves = {}, song = null, start = 0, step = 0, muted = false, drunk = 0, fake = null, paused = false, delta = 0, last = 0, live = false, layer = 9; // layer: 0 барабаны, 1 бас, 2 аккорды, 3+ всё
  const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const midi = n => { const m = /^([A-G])([#b]?)(\d)$/.exec(n); return 12 * (+m[3] + 1) + N[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); };
  const freq = m => 440 * Math.pow(2, (m - 69) / 12);
  const CH = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10] };
  const chord = c => { const m = /^([A-G][#b]?)(m|7)?$/.exec(c), r = midi(m[1] + '3'); return { root: r, notes: CH[m[2] || ''].map(i => r + i) }; };
  const parse = bar => { let t = 0; return bar.split(' ').map(s => { const [n, l] = s.split('.'), e = { t, n: n === 'r' ? null : midi(n), l: +l }; t += +l; return e; }); };

  // Каждая песня: темп, аккорды по тактам, мелодия (нота.длина в шестнадцатых), стиль аккомпанемента, барабаны.
  const SONGS = {
    jam: { bpm: 104, style: 'oom', drums: ['K...h...S...h...'], ch: 'Am F C G', mel: ['r.16', 'r.16', 'r.16', 'r.16'] },
    rock: { bpm: 132, style: 'drive', lead: true, drums: ['K.h.S.h.K.h.S.h.', 'K.h.S.hhK.K.S.SS'], ch: 'Em Em Em Em C D Em G C B7 C D Em Em C D G B7 Em Em C D Em D C Em', mel: ['r.16', 'r.16', 'E5.4 G5.4 B5.4 G5.4', 'A5.4 G5.2 F#5.2 E5.8', 'C5.4 E5.4 G5.4 E5.4', 'F#5.4 E5.2 D5.2 D5.4 F#5.4', 'E5.4 G5.4 B5.4 D6.4', 'B5.4 A5.2 G5.2 D5.8', 'C5.2 E5.2 G5.4 E5.2 G5.2 C6.4', 'B5.4 F#5.4 D#5.4 r.4', 'E5.2 G5.2 C6.4 B5.2 G5.2 E5.4', 'F#5.2 A5.2 D6.4 A5.2 F#5.2 D5.4', 'E5.2 F#5.2 G5.2 A5.2 B5.4 G5.4', 'B5.6 A5.2 G5.4 E5.4', 'C6.4 B5.2 G5.2 E5.2 G5.2 C6.4', 'D6.4 A5.2 F#5.2 D5.2 F#5.2 A5.4', 'B5.2 B5.2 D6.2 B5.2 G5.4 D5.4', 'F#5.2 D#5.2 F#5.2 B5.2 B5.4 r.4', 'E5.2 G5.2 B5.2 G5.2 E5.2 G5.2 B5.4', 'A5.2 G5.2 F#5.2 G5.2 E5.4 E5.4', 'C5.2 E5.2 G5.2 E5.2 C6.4 G5.4', 'D5.2 F#5.2 A5.2 F#5.2 D6.4 A5.4', 'E5.2 G5.2 B5.2 D6.2 E6.4 B5.4', 'D6.2 A5.2 F#5.2 A5.2 D6.4 F#5.4', 'C6.2 B5.2 G5.2 E5.2 F#5.4 D#5.4', 'E5.4 B4.4 E5.8'] },
    hush: { bpm: 92, style: 'arp', drums: ['K.......h.......'], ch: 'Am E7 F C Dm Am E7 Am', mel: ['A4.2 r.2 C5.2 r.2 E5.4 r.4', 'G#4.2 r.2 B4.2 r.2 D5.4 r.4', 'A4.2 r.2 C5.2 r.2 F5.4 E5.4', 'E5.2 r.2 C5.2 r.2 G4.8', 'F5.2 r.2 D5.2 r.2 A4.4 r.4', 'E5.2 r.2 C5.2 r.2 A4.4 r.4', 'B4.2 D5.2 G#4.2 B4.2 E4.8', 'A4.4 r.12'] },
    title: { bpm: 100, style: 'arp', drums: ['K...h...S...h...'], ch: 'Am Dm G C F Dm E7 Am', mel: ['E5.4 E5.2 D5.2 C5.4 A4.4', 'F5.4 F5.2 E5.2 D5.8', 'D5.4 D5.2 C5.2 B4.4 G4.4', 'E5.4 D5.2 C5.2 C5.8', 'A4.2 C5.2 F5.4 E5.4 C5.4', 'D5.2 F5.2 A5.4 G5.2 F5.2 E5.2 D5.2', 'E5.4 G#5.4 B5.4 G#5.2 E5.2', 'A5.6 E5.2 A4.8'] },
    meadow: { bpm: 138, style: 'oom', drums: ['K.h.S.h.K.h.S.h.', 'K.h.S.h.K.K.S.hh'], ch: 'C G Am F C G F G Am F C G Am F G G', mel: ['E5.2 G5.2 G5.2 A5.2 G5.2 E5.2 C5.2 D5.2', 'D5.2 B4.2 D5.4 G5.4 r.2 D5.2', 'C5.2 E5.2 E5.2 G5.2 A5.4 E5.4', 'F5.2 E5.2 F5.2 A5.2 G5.6 r.2', 'E5.2 G5.2 G5.2 A5.2 C6.4 G5.4', 'B5.2 A5.2 G5.2 D5.2 G5.4 r.4', 'A5.2 G5.2 F5.2 E5.2 F5.2 A5.2 C6.2 A5.2', 'G5.4 G5.2 F5.2 G5.2 F5.2 D5.4', 'A4.2 C5.2 E5.2 A5.6 G5.4', 'F5.2 E5.2 C5.2 A4.6 C5.4', 'G4.2 C5.2 E5.2 G5.6 E5.4', 'D5.4 E5.2 D5.2 B4.8', 'A4.2 C5.2 E5.2 A5.6 B5.4', 'C6.4 B5.2 A5.2 F5.4 A5.4', 'G5.2 r.2 G5.2 r.2 A5.2 r.2 B5.4', 'D6.4 B5.4 G5.4 D5.4'] },
    cave: { bpm: 112, style: 'arp', drums: ['K.....h.S.....h.', 'K..K..h.S...h.h.'], ch: 'Am Am F E7 Am C Dm E7', mel: ['A4.3 E5.3 D5.2 C5.4 B4.4', 'A4.3 C5.3 E5.2 A5.8', 'A5.3 G5.3 F5.2 C5.8', 'B4.3 D5.3 G#4.2 E4.8', 'E5.3 E5.3 D5.2 C5.2 D5.2 E5.4', 'G5.3 E5.3 C5.2 G4.8', 'F5.3 D5.3 A4.2 D5.4 F5.4', 'E5.4 D5.4 B4.4 G#4.4'] },
    ice: { bpm: 150, style: 'drive', drums: ['K.h.S.h.K.K.S.h.', 'K.h.S.hhK.K.S.SS'], ch: 'Dm Bb C Am Dm Bb C Dm Gm Dm A Dm Bb C A A', mel: ['D5.2 A5.4 G5.2 F5.2 E5.2 D5.4', 'D5.2 F5.4 D5.2 Bb4.8', 'E5.2 G5.4 E5.2 C5.4 D5.2 E5.2', 'C5.2 E5.2 A5.4 E5.8', 'D5.2 A5.4 G5.2 F5.2 E5.2 D5.4', 'F5.2 Bb5.4 A5.2 F5.8', 'G5.2 E5.2 C5.2 E5.2 G5.4 A5.4', 'D5.12 r.4', 'Bb5.4 A5.2 G5.2 D5.8', 'A5.4 G5.2 F5.2 D5.8', 'E5.2 C#5.2 E5.2 G5.2 A5.4 G5.4', 'F5.4 E5.4 D5.8', 'D5.2 F5.2 Bb5.4 A5.4 F5.4', 'E5.2 G5.2 C6.4 Bb5.4 G5.4', 'A5.4 G5.2 E5.2 C#5.8', 'A4.2 C#5.2 E5.2 G5.2 A5.8'] },
    boss: { bpm: 126, style: 'drive', drums: ['K.hhS.h.K.hKS.h.', 'K.hhS.h.KKhKS.SS'], ch: 'Em Em C B7 Em G C B7', mel: ['E4.2 E4.1 E4.1 G4.2 E4.2 Bb4.4 A4.2 G4.2', 'E4.2 E4.1 E4.1 G4.2 E4.2 D5.4 B4.4', 'C5.2 C5.1 C5.1 E5.2 C5.2 G5.4 E5.4', 'D#5.4 F#5.4 B5.4 A5.2 F#5.2', 'B5.4 G5.2 E5.2 F#5.4 G5.4', 'D5.4 G5.2 B5.2 A5.4 G5.4', 'E5.2 G5.2 C6.4 B5.4 G5.4', 'F#5.2 D#5.2 B4.4 r.8'] },
    party: { bpm: 132, style: 'oom', drums: ['K.h.S.h.K.h.S.h.', 'K.hhS.h.K.KhS.SS'], ch: 'C F G C Am F G C', mel: ['G5.2 G5.2 E5.2 G5.2 C6.4 G5.4', 'A5.2 A5.2 F5.2 A5.2 C6.8', 'B5.2 B5.2 G5.2 B5.2 D6.4 B5.4', 'C6.4 G5.2 E5.2 C5.8', 'A5.2 B5.2 C6.4 A5.4 E5.4', 'F5.2 A5.2 C6.4 A5.4 F5.4', 'G5.2 A5.2 B5.2 D6.2 G5.4 B5.4', 'C6.4 r.2 C6.2 C6.8'] },
    forest: { bpm: 124, style: 'oom', drums: ['K..hS..hK..hS..h', 'K..hS..hK.K.S.hh'], ch: 'Am Em F C Dm Am E7 Am', mel: ['A4.2 B4.2 C5.4 E5.4 C5.4', 'B4.4 G4.4 E4.4 G4.4', 'A4.2 C5.2 F5.4 E5.2 D5.2 C5.4', 'E5.6 D5.2 C5.4 G4.4', 'F5.4 D5.2 F5.2 A5.4 F5.4', 'E5.4 C5.2 E5.2 A5.4 E5.4', 'G#5.4 E5.4 D5.4 B4.4', 'A4.8 r.4 E4.4'] },
    cellar: { bpm: 142, style: 'drive', drums: ['K..KS...K.K.S...', 'K..KS..hK.K.S.SS'], ch: 'Dm Gm A Dm Bb Gm A Dm', mel: ['D5.3 D5.1 F5.2 E5.2 D5.4 A4.4', 'G5.3 G5.1 Bb5.2 A5.2 G5.4 D5.4', 'C#5.3 E5.1 A5.4 G5.2 E5.2 C#5.4', 'F5.4 E5.4 D5.8', 'D5.2 F5.2 Bb5.4 A5.2 G5.2 F5.4', 'G5.2 A5.2 Bb5.4 A5.2 G5.2 D5.4', 'E5.3 C#5.1 A4.4 C#5.2 E5.2 G5.4', 'F5.2 E5.2 D5.4 D5.8'] },
    sanat: { bpm: 100, style: 'arp', drums: ['K..h..h.S..h..h.'], ch: 'Am D7 G C F Dm E7 Am', mel: ['E5.4 C5.4 A4.6 B4.2', 'C5.4 A4.4 F#4.8', 'D5.4 B4.4 G4.6 A4.2', 'B4.4 G4.4 E4.8', 'A4.2 C5.2 E5.4 F5.4 E5.4', 'D5.4 F5.4 A5.4 F5.4', 'E5.4 D5.4 B4.4 G#4.4', 'A4.12 r.4'] },
    dream: { bpm: 118, style: 'arp', drums: ['K..h..K.S..h..h.', 'K.hhS.K.K.hhS.SS'], ch: 'C Ab F Fm C Ab Bb G7', mel: ['G5.3 E5.3 C5.2 G5.4 C6.4', 'Eb5.3 C5.3 Ab4.2 Eb5.8', 'A5.3 F5.3 C5.2 A5.4 F5.4', 'Ab5.3 F5.3 C5.2 F5.8', 'E5.2 G5.2 C6.4 B5.2 G5.2 E5.4', 'Eb5.2 Ab5.2 C6.4 Ab5.4 Eb5.4', 'D5.2 F5.2 Bb5.4 A5.2 F5.2 D5.4', 'G5.4 F5.4 D5.4 B4.4'] },
    map: { bpm: 108, style: 'oom', drums: ['K...S...K...S.h.'], ch: 'C Am F G C Am Dm G', mel: ['C5.4 E5.2 G5.2 E5.4 C5.4', 'A4.4 C5.2 E5.2 C5.4 A4.4', 'F5.4 A5.2 F5.2 C5.8', 'D5.4 G5.2 F5.2 D5.8', 'E5.4 G5.2 C6.2 B5.4 G5.4', 'A5.4 E5.2 C5.2 E5.8', 'F5.4 D5.2 F5.2 A5.4 F5.4', 'G5.4 B4.4 D5.4 r.4'] },
    boss2: { bpm: 136, style: 'drive', drums: ['K.h.K.h.K.h.K.h.', 'K.hhK.hhK.S.KSSS'], ch: 'Am Am F G Am Am F E7', mel: ['A4.2 A4.2 C5.2 A4.2 E5.2 D5.2 C5.2 A4.2', 'A4.2 A4.2 C5.2 A4.2 G5.4 E5.4', 'F5.2 F5.2 A5.2 F5.2 C6.2 A5.2 F5.4', 'G5.2 G5.2 B5.2 G5.2 D6.4 B5.4', 'A5.4 E5.4 C5.4 E5.4', 'A5.2 B5.2 C6.4 B5.2 A5.2 E5.4', 'F5.2 A5.2 C6.2 A5.2 F5.2 A5.2 C6.4', 'B5.4 G#5.4 E5.4 G#5.4'] },
    boss3: { bpm: 116, style: 'drive', drums: ['K...S..KK...S...', 'K..KS..KK..KS.SS'], ch: 'Dm Dm Bb A Dm F Bb A', mel: ['D4.4 D4.2 F4.2 A4.4 G4.2 F4.2', 'D4.4 D4.2 F4.2 C5.4 A4.4', 'Bb4.4 D5.2 F5.2 D5.4 Bb4.4', 'A4.4 C#5.4 E5.4 C#5.4', 'D5.4 F5.4 A5.4 G5.2 F5.2', 'C5.4 F5.2 A5.2 G5.4 F5.4', 'Bb4.2 D5.2 F5.4 G5.4 F5.4', 'E5.4 C#5.4 A4.8'] },
    belka: { bpm: 150, style: 'drive', drums: ['K.h.S.hhK.h.S.h.', 'KKh.S.hhKKhKS.SS'], ch: 'Em F Em F C B7 Em B7', mel: ['E5.1 F5.1 E5.1 D#5.1 E5.4 B4.4 E5.4', 'F5.1 G5.1 F5.1 E5.1 F5.4 C5.4 F5.4', 'E5.2 G5.2 B5.2 G5.2 E6.4 B5.4', 'F5.2 A5.2 C6.2 A5.2 F5.8', 'C5.2 E5.2 G5.4 C6.4 G5.4', 'D#5.2 F#5.2 B5.4 A5.4 F#5.4', 'G5.2 F#5.2 E5.4 B5.4 G5.4', 'F#5.4 D#5.4 B4.8'] },
    summit: { bpm: 156, style: 'drive', drums: ['K.h.S.h.K.K.S.h.', 'K.hhS.hhK.K.S.SS'], ch: 'Am F C G Am F E7 E7', mel: ['A4.2 C5.2 E5.4 A5.6 G5.2', 'F5.4 A5.4 G5.2 F5.2 C5.4', 'E5.4 G5.4 C6.6 B5.2', 'B5.4 D5.4 G5.8', 'A5.4 E5.2 A5.2 C6.4 B5.2 A5.2', 'A5.2 G5.2 F5.4 C6.4 A5.4', 'G#5.4 B5.4 E5.8', 'E5.2 F#5.2 G#5.2 B5.2 D6.4 B5.4'] },
  };
  const prep = s => { s.chords = s.ch.trim().split(' ').map(chord); s.bars = s.mel.map(parse); if (s.chords.length !== s.bars.length && s.lead) throw new Error('chords/bars ' + s.ch); }; for (const k in SONGS) prep(SONGS[k]);

  function pulse(d) { const n = 24, re = new Float32Array(n), im = new Float32Array(n); for (let i = 1; i < n; i++) im[i] = 2 / (i * Math.PI) * Math.sin(Math.PI * i * d); return ac.createPeriodicWave(re, im); }
  function init() {
    if (ac) { if (!paused && ac.state !== 'running') ac.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ac = new AC(); if (ac.state === 'suspended') ac.resume();
    out = ac.createGain(); out.gain.value = muted ? 0 : 1.35; const cmp = ac.createDynamicsCompressor(); out.connect(cmp); cmp.connect(ac.destination);
    filt = ac.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 16000; filt.connect(out); musicBus = ac.createGain(); musicBus.gain.value = .62; musicBus.connect(filt);
    dist = ac.createGain(); dist.gain.value = 2.6; const ws = ac.createWaveShaper(), cab = ac.createBiquadFilter(), dg = ac.createGain(), cv = new Float32Array(513); for (let i = 0; i < 513; i++) cv[i] = Math.tanh((i / 256 - 1) * 3); ws.curve = cv; cab.type = 'lowpass'; cab.frequency.value = 3200; dg.gain.value = .2; dist.connect(ws); ws.connect(cab); cab.connect(dg); dg.connect(musicBus); // перегруженная гитара
    const lfo = ac.createOscillator(); lfo.frequency.value = .8; lfoGain = ac.createGain(); lfoGain.gain.value = 0; lfo.connect(lfoGain); lfo.start();
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); let v = 0; for (let i = 0; i < d.length; i++) { if (i % 3 === 0) v = Math.random() * 2 - 1; d[i] = v; }
    waves = { p12: pulse(.125), p25: pulse(.25), p50: pulse(.5) };
    if (song) { const s = song; song = null; play(s.name); }
    setInterval(pump, 25);
  }
  // Одна нота: f может скользить к f2
  function tone(w, f, t, len, vol, { f2, bus = out, att = .003, wob = true, sus = 0 } = {}) {
    const o = ac.createOscillator(), g = ac.createGain(); if (waves[w]) o.setPeriodicWave(waves[w]); else o.type = w;
    o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + len); if (wob) lfoGain.connect(o.detune);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + att); if (sus) g.gain.setValueAtTime(vol * .9, t + Math.max(att, len * sus)); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(g); g.connect(bus); o.start(t); o.stop(t + len + .02);
    o.onended = () => { try { lfoGain.disconnect(o.detune); } catch (e) { /* уже отключён */ } g.disconnect(); };
  }
  function noise(t, len, vol, { hp = 0, bus = out, rate = 1 } = {}) {
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = noiseBuf; s.loop = true; s.playbackRate.value = rate; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + len);
    if (hp) { const f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp; s.connect(f); f.connect(g); } else s.connect(g); g.connect(bus); s.start(t, Math.random() * .5); s.stop(t + len);
  }
  function playStep(s, n, t) {
    const len = s.bars.length, bar = Math.floor(n / 16) % len, pass = Math.floor(n / 16 / len), k = n % 16, st = 15 / s.bpm, c = s.chords[bar], b = musicBus, nn = c.notes; if (s.lead && pass) return; const heavy = s.heavy && bar >= s.heavy, style = heavy ? 'power' : s.style, DR = heavy ? s.drums2 : s.drums;
    for (const e of s.bars[bar]) if (e.t === k && e.n && (!s.lead || e.auto)) {
      tone(pass % 2 ? 'p12' : 'p25', freq(e.n), t, Math.max(.12, e.l * st * .95), .15, { bus: b });
      if (e.l >= 2) tone('p12', freq(e.n), t + st * 1.5, e.l * st * .6, .035, { bus: b }); // эхо
      if (pass % 2) { let h = e.n - 3; while (!nn.some(q => (q - h) % 12 === 0)) h--; tone('p50', freq(h), t, e.l * st * .8, .05, { bus: b }); }
    }
    const bass = (m, l) => tone('triangle', freq(m), t, l * st, .34, { bus: b }), root = c.root - 12;
    if (layer < 1) { /* только барабаны */ } else if (style === 'oom') { if (k % 8 === 0) bass(k ? root + 7 : root, 3); if (k % 8 === 4 || k % 8 === 6) for (const q of nn) tone('p50', freq(q + 12), t, .09, .03, { bus: b }); }
    else if (style === 'drive') { if (k % 2 === 0) bass(k % 8 === 6 ? root + 12 : root, 1.7); if (layer > 1 && k % 4 === 2) for (const q of nn) tone('p25', freq(q + 12), t, .07, .028, { bus: b }); }
    else if (style === 'power') { // X — открытый аккорд, x — приглушённый удар
      if (k % 2 === 0) bass(root, 1.8); const g = s.gtr[k]; if (g !== '.') { let l = 1; while (k + l < 16 && s.gtr[k + l] === '.') l++; const L = g === 'X' ? l * st * .92 : st * .8; for (const q of [0, 7, 12]) tone('sawtooth', freq(c.root + q), t, L, .1, { bus: dist, sus: g === 'X' ? .75 : 0 }); }
      if (s.organ && k === 0) for (const q of nn) tone('p50', freq(q + 12), t, st * 15, .022, { bus: b, att: .03, sus: .8 });
    } else if (style === 'organ') { if (k % 8 === 0) bass(k ? root + 7 : root, 7); if (k === 0) for (const q of nn) { tone('triangle', freq(q + 12), t, st * 16, .09, { bus: b, att: .12, sus: .8 }); tone('p50', freq(q), t, st * 16, .02, { bus: b, att: .2, sus: .8 }); } if (k % 4 === 2) tone('p25', freq(nn[(k >> 2) % nn.length] + 24), t, .5, .025, { bus: b }); }
    else { if (k % 8 === 0) bass(root, 6); if (k % 2 === 0) tone('p25', freq(nn[[0, 1, 2, 1][(k >> 1) % 4] % nn.length] + 12 + (k >= 8 ? 12 : 0)), t, .2, .045, { bus: b }); }
    const d = DR[bar % 4 === (s.gtr ? 1 : 3) ? DR.length - 1 : 0][k]; // в гараже два такта вступления, поэтому сбивка сдвинута
    if (d === 'K') tone('triangle', 150, t, .13, .5, { f2: 42, bus: b, wob: false }); else if (d === 'S') { noise(t, .12, .2, { hp: 900, bus: b }); tone('triangle', 220, t, .07, .2, { f2: 110, bus: b, wob: false }); } else if (d === 'h') noise(t, .035, .07, { hp: 6000, bus: b });
  }
  // Часы игры. Пока звук идёт — это время аудио; если его нет (iOS, автоплей), тикаем сами и не даём времени прыгать.
  function clock() {
    const sys = performance.now() / 1000; if (paused) return last; const on = !!ac && ac.state === 'running';
    if (on) { if (!live) { start += ac.currentTime - last; step = Math.max(0, song ? Math.ceil((ac.currentTime - start) / (15 / song.bpm)) : 0); } last = ac.currentTime; delta = last - sys; } else last = sys + delta;
    live = on; return last;
  }
  function pump() { if (!song || !ac || ac.state !== 'running' || paused) return; clock(); const st = 15 / song.bpm; while (start + step * st < ac.currentTime + .13) { const t = start + step * st; if (t > ac.currentTime - .05) playStep(song, step, Math.max(t, ac.currentTime)); step++; } }
  function play(name, again) { if (song && song.name === name && !again) return; song = Object.assign({ name }, SONGS[name]); song.lead = song.lead && !!again; step = 0; start = clock() + .08; }
  // Позиция в долях; учитываем задержку вывода, чтобы «в ритм» значило «как слышно».
  function beat() { if (fake) return fake(); if (!song) return performance.now() / 500; const now = clock() - (live ? Math.min(.12, ac.outputLatency || ac.baseLatency || 0) : 0); return Math.max(0, (now - start) * song.bpm / 60); }
  function curChord() { if (!song) return chord('Am'); return song.chords[Math.floor(beat() / 4) % song.chords.length]; }
  const sfx = {
    strum(perfect, n) { const c = curChord(), t = ac.currentTime, v = [c.notes[0], c.notes[2], c.notes[0] + 12, c.notes[1] + 12, c.notes[2] + 12, c.notes[0] + 24]; if (n % 2) v.reverse(); v.forEach((m, i) => { tone('p25', freq(m), t + i * .014, .42, .13); tone('sawtooth', freq(m), t + i * .014, .09, .06); }); noise(t, .03, .07, { hp: 3000 }); if (perfect) tone('triangle', freq(c.notes[n % 3] + 36), t + .06, .3, .16); },
    jump() { tone('p25', 210, ac.currentTime, .13, .12, { f2: 520 }); }, land() { noise(ac.currentTime, .05, .06, { rate: .4 }); },
    boing() { const t = ac.currentTime; tone('p50', 180, t, .28, .2, { f2: 900 }); tone('triangle', 90, t, .2, .3, { f2: 400 }); },
    sloth() { const t = ac.currentTime; [0, 4, 7, 12, 16].forEach((i, k) => tone('p25', freq(72 + i), t + k * .06, .22, .13)); },
    item() { const t = ac.currentTime; tone('p50', 660, t, .08, .12); tone('p50', 990, t + .07, .16, .12); },
    drink() { const t = ac.currentTime; for (let i = 0; i < 3; i++) tone('sine', 190 - i * 18, t + i * .13, .1, .4, { f2: 420 - i * 40 }); },
    hic() { tone('p50', 330, ac.currentTime, .09, .17, { f2: 760 }); },
    hurt() { const t = ac.currentTime; tone('sawtooth', 420, t, .3, .2, { f2: 80 }); noise(t, .12, .16); },
    pick(n = 0) { tone('p50', 880 * Math.pow(2, Math.min(n, 12) / 12), ac.currentTime, .09, .07); tone('p25', 1320 * Math.pow(2, Math.min(n, 12) / 12), ac.currentTime + .04, .1, .06); }, slam() { const t = ac.currentTime; tone('triangle', 200, t, .25, .6, { f2: 34 }); noise(t, .16, .25, { rate: .4 }); }, dash() { noise(ac.currentTime, .16, .18, { hp: 1200, rate: 1.4 }); tone('p25', 300, ac.currentTime, .14, .08, { f2: 900 }); }, solo() { const t = ac.currentTime; [0, 3, 5, 7, 10, 12].forEach((i, k) => tone('sawtooth', freq(curChord().root + 24 + i), t + k * .03, .16, .12)); }, clank() { tone('p50', 240, ac.currentTime, .06, .16); tone('p12', 1250, ac.currentTime, .12, .08); }, key() { const t = ac.currentTime; [76, 80, 83, 88].forEach((m, k) => tone('p25', freq(m), t + k * .06, .2, .12)); }, door() { const t = ac.currentTime; noise(t, .3, .2, { rate: .3 }); tone('p50', 130, t, .3, .16, { f2: 260 }); }, flip() { tone('sine', 220, ac.currentTime, .35, .3, { f2: 880 }); }, power() { const t = ac.currentTime; [57, 61, 64, 69, 73, 76, 81, 85, 88].forEach((m, k) => { tone('p25', freq(m), t + k * .11, .7, .12); tone('triangle', freq(m - 12), t + k * .11, .5, .2); }); },
    charm() { const t = ac.currentTime; [0, 7, 12].forEach((i, k) => tone('p12', freq(76 + i), t + k * .05, .14, .12)); },
    fire() { const t = ac.currentTime; noise(t, .5, .16, { rate: .5 }); [57, 64, 69, 72, 76].forEach((m, k) => tone('p25', freq(m), t + k * .07, .5, .1)); },
    crystal() { const t = ac.currentTime; [0, 7, 14, 21].forEach((i, k) => tone('sine', freq(81 + i), t + k * .07, .6, .14)); },
    throw() { noise(ac.currentTime, .1, .1, { hp: 1800 }); }, pop() { tone('p50', 500, ac.currentTime, .06, .1, { f2: 200 }); },
    stomp() { const t = ac.currentTime; tone('triangle', 130, t, .4, .7, { f2: 28 }); noise(t, .3, .3, { rate: .25 }); },
    rumble() { noise(ac.currentTime, 2.2, .3, { rate: .1 }); }, blip() { tone('p50', 380 + Math.random() * 80, ac.currentTime, .03, .045); }, menu() { tone('p25', 520, ac.currentTime, .07, .1); },
    bad() { const t = ac.currentTime; tone('p50', 185, t, .22, .14); tone('p50', 196, t, .22, .14); },
    win() { const t = ac.currentTime; [60, 64, 67, 72, 76, 79, 84].forEach((m, k) => { tone('p25', freq(m), t + k * .09, .6, .13); tone('triangle', freq(m - 12), t + k * .09, .4, .2); }); },
  };
  const safe = {}; for (const k in sfx) safe[k] = (...a) => { if (ac && ac.state === 'running') sfx[k](...a); };
  return {
    init, play, beat, sfx: safe, setDrunk(v) { if (v === drunk || !ac) return; drunk = v; lfoGain.gain.setTargetAtTime(v * 45, ac.currentTime, .3); filt.frequency.setTargetAtTime(v ? 2600 / v : 16000, ac.currentTime, .3); },
    layer(n) { layer = n; }, add(k, s) { SONGS[k] = s; prep(s); },
    // Нота игрока: kind 0 — друг, 1 — Никита (n — номер стрелки), 2 — мелодия песни (n — нота), 3 — то же с перегрузом
    lead(n, kind, len = .4) { if (!ac || ac.state !== 'running') return; const t = ac.currentTime; if (kind === 3) { len = Math.max(.18, len); tone('sawtooth', freq(n), t, len, .16, { bus: dist, sus: .7 }); tone('p25', freq(n), t, len, .15, { sus: .6 }); tone('p12', freq(n), t + .18, len, .04); return; } if (kind < 2) { const q = curChord().notes; n = [q[0], q[1], q[2], q[0] + 12][n] + (kind ? 12 : 24); } len = Math.max(.16, len); tone(kind ? 'p25' : 'p50', freq(n), t, len, kind ? .2 : .13); if (kind) tone('sawtooth', freq(n), t, len * .5, .07); if (kind === 2) { tone('p12', freq(n - 12), t, len, .07); if (layer > 2) tone('p50', freq(n + 12), t, len * .8, .05); } },
    get bpm() { return song ? song.bpm : 120; }, get name() { return song && song.name; }, get muted() { return muted; },
    mute() { muted = !muted; if (out) out.gain.value = muted ? 0 : 1.35; }, pause(p) { if (p === paused) return; if (p) clock(); else delta = last - performance.now() / 1000; paused = p; live = false; if (ac) (p ? ac.suspend() : ac.resume()).catch(() => {}); }, setFake(f) { fake = f; }, SONGS,
  };
})();
