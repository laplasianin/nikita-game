// Вход. Отладка: ?boss=kir | ?mini=still&lv=2 | ?stage=garage1, плюс &diff=0..2, &lang=en, &coop=1
const TEST_STAGE = { id: 'test', bg: 'garage', music: 'e_garage', len: 1500, arenas: [
  { x: 0, waves: [[['bum', 0, 1, 30], ['gop', 0, 1, 50, 40]], [['gop', 1, 1, 20], ['bum', 1, -1, 40, 20], ['taster', 0, 1, 55, 30]]], items: [['bottle', 240, 40], ['crate', 330, 20], ['mop', 180, 60]] },
  { x: 500, waves: [[['tray', 0, 1, 30], ['scoot', 0, 1, 40, 30]], [['loader', 0, 1, 40], ['auditor', 0, 1, 20, 50]]], items: [['siphon', 200, 30], ['pickle', 300, 60]] },
  { x: 1000, waves: [[['lawyer', 0, 1, 40], ['lawyer', 1, -1, 20, 50], ['gop', 2, 1, 50, 80]]], items: [['lunch', 100, 60]] } ] };
{ const q = new URLSearchParams(location.search), g = k => q.get(k), again = f => r => { window.__res = r; f(); };
  if (g('lang') && LANGS.includes(g('lang'))) setLang(g('lang')); const diff = g('diff') === null ? undefined : +g('diff'); let first = null;
  const dbg = f => ({ id: 'boot', enter: f, update() {}, draw() { c.fillStyle = INK; c.fillRect(0, 0, VW, VH); } });
  if (g('coop')) setCoop(true); const o = f => ({ diff, coop: !!g('coop'), onEnd: again(f) });
  if (g('boss')) { const f = () => goto(Brawl, BossStage[g('boss')], o(f)); first = dbg(f); }
  else if (g('mini')) { const f = () => goto(MiniScene, g('mini'), +g('lv') || 1, { stock: 75, friends: (g('friends') || '').split(',').filter(Boolean), onEnd: again(f) }); first = dbg(f); }
  else if (g('stage')) { const f = () => goto(Brawl, g('stage') === 'test' || typeof STAGES === 'undefined' ? TEST_STAGE : stageOf(g('stage')), o(f)); first = dbg(f); }
  else first = typeof Title2 !== 'undefined' ? Title2 : dbg(() => goto(Brawl, TEST_STAGE, o(() => {})));
  boot(first); }
