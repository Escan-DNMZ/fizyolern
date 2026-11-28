// Tests für „Günün kelimeleri“ (js/words.js): Abstände, Tagesauswahl, 6 Wochen Ablauf.
// Aufruf: node tools/test_words.mjs
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

// Uhr, die sich tageweise vorstellen lässt
let NOW = new Date(2026, 9, 15, 7, 30).getTime();
const RealDate = Date;
globalThis.Date = class extends RealDate {
  constructor(...a) { if (a.length) super(...a); else super(NOW); }
  static now() { return NOW; }
};
const mem = {};
globalThis.localStorage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } };

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const imp = (p) => import(pathToFileURL(path.join(root, p)));
const store = await imp('js/store.js');
const { BOX_DAYS, MAX_REVIEW, WORDS_PER_DAY, planWords, stepWord, todaysWords, recordWord, markKnown, allWords } = await imp('js/words.js');

let fail = 0, n = 0;
const ok = (cond, msg) => { n++; if (!cond) { fail++; console.log('✗', msg); } };

// ── Abstände ──
ok(BOX_DAYS.every((d, i) => !i || d > BOX_DAYS[i - 1]), 'Abstände wachsen von Fach zu Fach');
ok(stepWord({ box: 0 }, true).days >= 3, 'neu + richtig: nicht schon morgen wieder');
ok(stepWord({ box: 3 }, false).box === 1 && stepWord({ box: 3 }, false).days === 1, 'falsch: Fach 1, morgen wieder');
ok(stepWord({ box: 6 }, true).box === 6, 'letztes Fach bleibt das letzte');
const near = stepWord({ box: 3 }, false, true);
ok(near.box === 3 && near.days === BOX_DAYS[3], 'Artikel falsch: Fach bleibt, Abstand des Fachs (nicht täglich)');
ok(stepWord({ box: 0 }, false, true).days === 1, 'Artikel falsch bei neuem Wort: morgen');

// ── Tagesauswahl ──
const L = (due, fresh) => [...Array(due).fill(0).map((_, i) => ({ w: 'd' + i, due: true })), ...Array(fresh).fill(0).map((_, i) => ({ w: 'n' + i, due: false }))];
const cnt = (arr, c) => arr.filter((w) => w[0] === c).length;
ok(cnt(planWords(L(20, 50)), 'd') === MAX_REVIEW && cnt(planWords(L(20, 50)), 'n') === 2, 'viele fällig: 3 Wiederholungen + 2 neue');
ok(cnt(planWords(L(1, 50)), 'n') === 4, 'wenig fällig: mit neuen auffüllen');
ok(cnt(planWords(L(20, 1)), 'd') === 4 && cnt(planWords(L(20, 1)), 'n') === 1, 'nur 1 neues übrig: 4 Wiederholungen');
ok(cnt(planWords(L(20, 0)), 'd') === 5, 'keine neuen mehr: 5 Wiederholungen');
ok(planWords(L(0, 0)).length === 0 && planWords(L(2, 0)).length === 2, 'nichts/wenig da: keine Lücken erfinden');
ok(planWords(L(20, 50))[0] === 'd0', 'Reihenfolge der Kandidaten bleibt (am längsten fällige zuerst)');

// ── 6 Wochen, alles richtig (morgens zählt) ──
const total = allWords().length;
const seen = {}, perDay = [];
let noNew = 0, sameAsYesterday = 0, prev = [];
for (let day = 0; day < 44; day++) {
  const ws = todaysWords();
  ok(ws.length === WORDS_PER_DAY || Object.keys(seen).length >= total, `Tag ${day}: ${ws.length} Wörter`);
  ok(new Set(ws.map((w) => w.id)).size === ws.length, `Tag ${day}: Wort doppelt`);
  const fresh = ws.filter((w) => !seen[w.id]).length;
  if (!fresh && Object.keys(seen).length < total) noNew++;
  if (ws.filter((w) => prev.includes(w.id)).length) sameAsYesterday++;
  prev = ws.map((w) => w.id);
  for (const w of ws) { seen[w.id] = (seen[w.id] || 0) + 1; recordWord(w.id, true); }
  perDay.push(fresh);
  NOW += 86400000;
}
ok(noNew === 0, `alles richtig: ${noNew} Tage ohne neues Wort, obwohl noch ungesehene da sind`);
ok(sameAsYesterday === 0, `alles richtig: an ${sameAsYesterday} Tagen ein Wort vom Vortag`);
ok(Object.keys(seen).length >= Math.min(total, 85), `nach 44 Tagen erst ${Object.keys(seen).length} von ${total} Wörtern gesehen`);
ok(Math.max(...Object.values(seen)) <= 4, `ein gewusstes Wort kam an ${Math.max(...Object.values(seen))} Tagen`);

// ── falsch → morgen wieder; „Biliyorum“ ersetzt durch ein anderes Wort ──
const w0 = todaysWords()[0];
recordWord(w0.id, false);
ok(store.get().words[w0.id].box === 1 && store.get().words[w0.id].due === store.today(1), 'falsch: morgen fällig');
const before = store.day().words.slice();
const w1 = todaysWords()[1];
const repl = markKnown(w1.id);
ok(!store.day().words.includes(w1.id) || !repl, '„Biliyorum“: Wort verlässt den Tag');
ok(!repl || !before.includes(repl.id), '„Biliyorum“: Ersatz ist ein anderes Wort');
ok(store.get().words[w1.id].box >= 4, '„Biliyorum“: spätes Fach');
NOW += 86400000;
ok(todaysWords().some((w) => w.id === w0.id), 'falsches Wort ist am nächsten Tag dabei');

console.log(fail ? `\n${fail} von ${n} FEHLER` : `\nAlle ${n} Tests bestanden`);
process.exit(fail ? 1 : 0);
