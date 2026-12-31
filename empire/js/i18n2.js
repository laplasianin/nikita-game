// Переводы. Русская строка служит ключом; каждый модуль добавляет свои строки через addTR(`ру|en|es` построчно).
// В шрифте первой игры заглавные Й, Ё, Á, Ñ и подобные ужаты ради знака и среди соседей похожи на строчные («ГЕННАДИй», «CAñóN»).
// Здесь буква в полный рост, а знак рисуется отдельно, на три строки выше клетки. Для самого шрифта знак — буква из частной области Юникода
{
  const BASE = { Й: 'И', Ё: 'Е', Á: 'A', É: 'E', Í: 'I', Ó: 'O', Ú: 'U', Ü: 'U', Ñ: 'N' }, MARK = { Й: '\ue001', Ё: '\ue002', Ü: '\ue002', Ñ: '\ue003' }, UP = 3, HAS = /[ЙЁÁÉÍÓÚÜÑ]/, ANY = /[^ЙЁÁÉÍÓÚÜÑ]/g;
  for (const k in BASE) FONT[k] = FONT[BASE[k]];
  FONT['\ue001'] = '4438000000000000'; FONT['\ue002'] = '006c000000000000'; FONT['\ue003'] = '3458000000000000'; FONT['\ue004'] = '0c18000000000000';
  // Дополняем text() сразу после art.js, до первых вывесок: событие load у скрипта приходит раньше, чем запустится следующий
  const hook = () => {
    if (typeof text !== 'function') return; document.removeEventListener('load', hook, true); const old = text;
    text = function (g, s, x, y, col = '#ffffff', o = {}) { old(g, s, x, y, col, o); const q = tr(s); if (HAS.test(q)) old(g, q.replace(ANY, ' ').replace(/[^ ]/g, ch => MARK[ch] || '\ue004'), x, Math.round(y) - UP * (o.scale || 1), col, o); };
  };
  document.addEventListener('load', hook, true);
}
const LANGS = ['ru', 'en', 'es'], LANG_N = { ru: 'РУ', en: 'ENG', es: 'ESP' }, TR = {}, CYR = /[а-яё]/i;
let lang = 'ru', trMemo = {}, trKeys = null;
try { const l = localStorage.getItem('nikita-lang'); if (LANGS.includes(l)) lang = l; } catch (e) { /* хранилище недоступно */ }
function addTR(rows) { for (const row of rows.split('\n')) { if (!row.trim()) continue; const [ru, en, es] = row.split('|'); if (es === undefined) throw new Error('перевод: ' + row); TR[ru] = { en, es }; } trKeys = null; trMemo = {}; }
// Целая фраза либо, для составных строк, самые длинные знакомые куски
function tr(s) {
  s = String(s); if (lang === 'ru' || !CYR.test(s)) return s; if (TR[s]) return TR[s][lang]; const id = lang + s; if (trMemo[id]) return trMemo[id];
  trKeys = trKeys || Object.keys(TR).filter(k => k.trim().length > 1).sort((a, b) => b.length - a.length);
  let r = s; for (const k of trKeys) if (r.includes(k)) { r = r.split(k).join(TR[k][lang]); if (!CYR.test(r)) break; } return trMemo[id] = r;
}
function setLang(l) { lang = l; document.documentElement.lang = l; try { localStorage.setItem('nikita-lang', l); } catch (e) { /* не страшно */ } }
const nextLang = () => setLang(LANGS[(LANGS.indexOf(lang) + 1) % 3]);
document.documentElement.lang = lang;
