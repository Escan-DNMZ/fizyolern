// Tests für „Soruyu çöz“ (js/frage.js, js/frageview.js, store/report): Fragetext zerlegen, eigene Analyse prüfen,
// Antwort vor der Musterlösung prüfen, Fehlerarten, Übung „Soru dili“, Bericht.
// Aufruf: node tools/test_frage.mjs   (erfundene Fragen im Prüfungsstil, keine Originalfragen)
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

let pass = 0, fail = 0;
const ok = (c, name) => { if (c) pass++; else { fail++; console.log('  ✗ ' + name); } };
const eq = (a, b, name) => ok(JSON.stringify(a) === JSON.stringify(b), `${name}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);

let NOW = new Date(2026, 11, 2, 7, 30).getTime(); // Mi 02.12.2026
const RealDate = Date;
globalThis.Date = class extends RealDate {
  constructor(...a) { if (a.length) super(...a); else super(NOW); }
  static now() { return NOW; }
};
const mem = {};
globalThis.localStorage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } };
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const imp = (p) => import(pathToFileURL(path.join(root, p)));
const F = await imp('js/frage.js');

// ───── Punkte, Pflichtbegriffe ─────
eq(F.parsePoints('Nenne drei Beispiele. (6 Punkte)'), { total: 6, split: null }, 'Punkte');
eq(F.parsePoints('Nenne … (2 + 3 Punkte)'), { total: 5, split: [2, 3] }, 'Punkte geteilt');
eq(F.parsePoints('Ohne Punkte'), null, 'keine Punkte');
eq(F.parseTerms('Beschreibe X. Verwende dabei die Fachbegriffe Vorhof, Kammer, Sehne und Klappe. (4 Punkte)'), ['Vorhof', 'Kammer', 'Sehne', 'Klappe'], 'Fachbegriffe');
eq(F.parseTerms('Erkläre Y. Verwende dabei die Begriffe venöser und arterieller Schenkel.'), ['venöser Schenkel', 'arterieller Schenkel'], 'Adjektiv bekommt das Nomen');
eq(F.parseTerms('Erkläre Y.'), [], 'keine Begriffe');

// ───── Teile und Operatoren ─────
const ops = (a) => a.parts.map((p) => p.op);
let a = F.analyse('Nenne die drei Schichten der Haut, beschreibe den Aufbau der Epidermis und erkläre, wie eine Blase entsteht. (7 Punkte)');
eq(ops(a), ['nenne', 'beschreibe', 'erklaere'], 'drei Operatoren in einem Satz');
eq(a.parts[0].count, 3, 'Anzahl „drei“');
ok(a.items === 7 && !a.guess, '7 Punkte = 7 Aussagen, sicher');

a = F.analyse('Vergleiche Typ-I- und Typ-II-Fasern hinsichtlich ihrer Farbe, ihrer Ermüdbarkeit sowie der Kontraktionsgeschwindigkeit. Begründe, warum Sprinter mehr Typ-II-Fasern haben. (8 Punkte)');
eq(ops(a), ['vergleiche', 'begruende'], 'Vergleich + Begründung');
eq(a.parts[0].objects, ['Typ-I-', 'Typ-II-Fasern'], 'Vergleich: Objekte');
eq(a.parts[0].criteria, ['Farbe', 'Ermüdbarkeit', 'Kontraktionsgeschwindigkeit'], 'Vergleich: Kriterien ohne Artikel');
ok(a.signals.includes('hinsichtlich') && a.signals.includes('sowie'), 'Signalwörter hinsichtlich/sowie');

a = F.analyse('Nenne die Hormone der Schilddrüse und ordne sie den Gruppen Stoffwechsel, Wachstum und Kalzium zu. (6 Punkte)');
eq(ops(a), ['nenne', 'ordne'], 'Nenne + Ordne zu');
eq(a.parts[1].groups, ['Stoffwechsel', 'Wachstum', 'Kalzium'], 'Gruppen');

a = F.analyse('Nenne die beiden Arten der Muskelkontraktion und erkläre kurz den Unterschied. (2 + 2 Punkte)');
eq(a.parts.map((p) => p.pts), [2, 2], 'Punkte je Teil');
ok(a.parts[1].flags.includes('kurz'), 'kurz erkannt');

a = F.analyse('Erkläre, was bei der Inspiration und bei der Exspiration passiert. (4 Punkte)');
eq(a.parts.length, 1, 'ein Operator = ein Teil');
eq(F.slots(a).length, 2, 'zwei Unterpunkte → zwei Antwortfelder');
ok(F.checkAnalyse(a, { n: 1, ops: ['erklaere'], items: 4 }).ok && F.checkAnalyse(a, { n: 2, ops: ['erklaere', 'erklaere'], items: 4 }).partsOk, '1 oder 2 Teile gelten beide');

a = F.analyse('Nenne drei Beispiele, z. B. aus dem Alltag. Erläutere eines davon mithilfe eines geeigneten Modells. (5 Punkte)');
eq(ops(a), ['nenne', 'erlaeutere'], '„z. B.“ beendet keinen Satz');
ok(a.parts[1].flags.includes('modell') && a.signals.includes('modell'), 'Modell-Hinweis');

a = F.analyse('Stelle den Ablauf der Blutgerinnung dar. (4 Punkte)');
eq(ops(a), ['beschreibe'], '„Stelle … dar“ = Beschreibe');
a = F.analyse('Die Patientin stellt sich mit Schmerzen vor. Beschreibe dein Vorgehen. (3 Punkte)');
eq(ops(a), ['beschreibe'], '„stellt sich vor“ ist kein Operator');
ok(a.parts[0].ctx && a.parts[0].ctx.includes('Patientin'), 'Fallbeschreibung als Kontext');

// unsicher: Fragewort, keine Punkte
a = F.analyse('Warum soll ein Reizhusten vermieden werden, und was kann der Patient dagegen tun?');
eq(a.parts.length, 2, 'zwei Fragesätze');
ok(a.guess && a.why.includes('frageWort') && a.why.includes('keinePunkte'), 'Fragewort ohne Punkte → Schätzung');
ok(F.checkAnalyse(a, { n: 2, ops: ['erklaere', 'nenne'], items: 3 }).opsOk, 'Fragewort: passender Operator gilt');
a = F.analyse('Beschreibe die Phasen des Hustens.');
ok(a.guess && a.why.includes('keinePunkte') && a.items >= 1, 'ohne Punkte: Anzahl geschätzt');
a = F.analyse('Lungenvolumen bei COPD');
ok(a.guess && a.why.includes('keinOperator') && a.parts.length === 1, 'ohne Operator: Schätzung, ein Teil');

// ───── eigene Analyse prüfen ─────
a = F.analyse('Nenne die drei Phasen der Wundheilung. Nenne zu jeder Phase den Zeitrahmen und beschreibe die Prozesse. (9 Punkte)');
let c = F.checkAnalyse(a, { n: 3, ops: ['nenne', 'nenne', 'beschreibe'], items: 9 });
ok(c.ok, 'richtige Analyse');
c = F.checkAnalyse(a, { n: 2, ops: ['nenne', 'erklaere'], items: 4 });
ok(!c.ok && !c.partsOk && !c.itemsOk, 'falsche Teile/Anzahl');
c = F.checkAnalyse(a, { n: 3, ops: ['nenne', 'nenne', 'erklaere'], items: 8 });
ok(!c.ok && c.partsOk && c.itemsOk && c.wrongOps.join() === 'beschreibe', 'falscher Operator wird benannt, ±1 Aussage gilt');

// ───── Antwort vor der Musterlösung prüfen ─────
const has = (text, term) => text.toLowerCase().includes(term.toLowerCase());
a = F.analyse('Beschreibe den Ablauf. Verwende dabei die Fachbegriffe Reiz, Schwelle und Antwort. Erkläre die Bedeutung. (6 Punkte)');
let r = F.checkAnswer(a, ['Ein Reiz erreicht die Schwelle. Dann folgt etwas.', ''], has);
eq(r.missingTerms, ['Antwort'], 'fehlender Pflichtbegriff');
eq(r.emptyParts, [1], 'leerer Teil');
ok(r.count === 2 && r.short, '2 Aussagen < 6 Punkte');
eq(F.countStatements('(1) erstens etwas (2) zweitens etwas\n- drittens etwas · viertens etwas'), 4, 'Aufzählungen zählen');
r = F.checkAnswer(a, ['Reiz, Schwelle, Antwort folgen aufeinander. Zweitens etwas hier. Drei Sätze hier.', 'Bedeutung ist groß. Noch ein Satz. Und noch einer.'], has);
ok(!r.missingTerms.length && !r.emptyParts.length && !r.short, 'vollständige Antwort ohne Warnung');

// ───── Fehlerart vorschlagen ─────
eq(F.suggestType({ check: { ok: false }, ans: null, rating: null, guess: false }), 'a', 'Analyse falsch → a');
eq(F.suggestType({ check: { ok: false }, ans: { emptyParts: [1], missingTerms: [], short: false }, rating: null, guess: true }), 'b', 'Schätzung zählt nicht als a');
eq(F.suggestType({ check: { ok: true }, ans: { emptyParts: [], missingTerms: ['x'], short: false } }), 'b', 'Begriff fehlt → b');
eq(F.suggestType({ check: { ok: true }, ans: { emptyParts: [], missingTerms: [], short: false }, rating: 0.5 }), 'c', 'alles da, aber nicht gekonnt → c');
eq(F.suggestType({ check: { ok: true }, ans: { emptyParts: [], missingTerms: [], short: false }, rating: 1 }), '', 'kein Fehler');

// ───── Speicher: Analyse, Fehlerart, Übung ─────
const store = await imp('js/store.js');
store.recordAnalyse('q1', false, { words: ['op:beschreibe', 'sw:hinsichtlich', 'xx:böse'] });
let e = store.get().frage.q1;
ok(e.m === 1 && e.miss === '2026-12-02' && e.ok.length === 0, 'falsche Analyse → offen');
eq(store.get().fwords, { 'op:beschreibe': { n: 1, last: '2026-12-02' }, 'sw:hinsichtlich': { n: 1, last: '2026-12-02' } }, 'nur gültige Wörter gezählt');
store.recordAnalyse('q2', false, { guess: true, words: ['op:nenne'] });
ok(!store.get().frage.q2.miss && !store.get().fwords['op:nenne'], 'Schätzung: nicht offen, nichts gezählt');
store.recordFehlerTyp('q1', 'a');
store.recordFehlerTyp('q3', 'c');
store.recordFehlerTyp('q3', 'x');
ok(store.get().frage.q1.ty.a === 1 && store.get().frage.q3.t === 'c' && !store.get().frage.q3.miss, 'Fehlerarten gespeichert, c nicht in der a-Liste');
store.recordFehlerTyp('q4', 'a');
ok(store.get().frage.q4.miss === '2026-12-02', 'a von Hand → in die Liste');
store.recordDrill(true); store.recordDrill(false, ['sw:jeweils']);
let d = store.get().days['2026-12-02'];
ok(d.faN === 2 && !d.faOk && d.eA === 2 && d.eC === 1 && d.sdN === 2 && d.sdOk === 1, 'Tageszähler');
// zwei verschiedene Tage richtig → nicht mehr offen
const { konzeptOpen } = await imp('js/stil.js');
store.recordAnalyse('q1', true);
ok(konzeptOpen(store.get().frage.q1), 'ein Tag richtig: noch offen');
NOW += 864e5;
store.recordAnalyse('q1', true);
ok(!konzeptOpen(store.get().frage.q1), 'zweiter Tag richtig: erledigt');
// Sicherung prüfen
const back = store.sanitize(JSON.parse(JSON.stringify({ ...store.get(), frage: { ...store.get().frage, bad: 'x', q9: { h: 'zwei', t: 'z', ty: { a: -1 } } }, fwords: { ...store.get().fwords, 'op:<b>': { n: 9 }, '__proto__': { n: 1 } } })));
ok(back.frage.q1.h === 2 && !back.frage.bad && back.frage.q9.h === 0 && !back.frage.q9.t && back.frage.q9.ty.a === 0, 'frage geprüft');
ok(!back.fwords['op:<b>'] && back.fwords['sw:jeweils'].n === 1, 'fwords geprüft');
ok(store.sanitize({}).frage && Object.keys(store.sanitize({}).frage).length === 0, 'alter Stand ohne Feld lädt');

// ───── Bericht-Zahlen ─────
const st = F.frageStats(store.get().frage, store.get().fwords, store.get().days, ['2026-12-03', '2026-12-02']);
ok(st.n === 3 && st.h === 2 && st.types7.a === 2 && st.types7.c === 1 && st.sd7.n === 2, 'Statistik');
ok(st.top[0].label === 'Beschreibe' || st.top[0].label === 'hinsichtlich' || st.top[0].label === 'jeweils / jeweilig / je', 'häufigste Wörter mit Anzeigenamen');
ok(st.open === 1, 'offen: q4');
const { buildReport } = await imp('js/report.js');
const rep = buildReport();
ok(rep.includes('❓') && rep.includes('(a)') && rep.includes('🔍'), 'Berichtszeilen');

// ───── Übung „Soru dili“ ─────
const V = await imp('js/frageview.js');
let seed = 1;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const pool = [
  { id: 'NO:1', q: 'Nenne die drei Schichten der Haut und erkläre ihre jeweilige Aufgabe. (6 Punkte)' },
  { id: 'NO:2', q: 'Vergleiche Arterien und Venen hinsichtlich Wandaufbau und Druck. (4 Punkte)' },
  { id: 'NO:3', q: 'Warum friert man bei Fieber?' },
];
const dq = V.drillQuiz(pool, 5, { 'sw:hinsichtlich': { n: 5 } }, rnd);
ok(dq.length === 5 && dq.every((x) => x.id.startsWith('SD:') && x.o.length >= 2 && x.a === 0 && x.cat === 'Soru dili'), '5 Übungen im Testformat');
ok(dq.every((x) => new Set(x.o).size === x.o.length), 'keine doppelten Optionen');
ok(dq.some((x) => x.id.startsWith('SD:sw:hinsichtlich')), 'oft verwechseltes Wort kommt vor');
ok(!dq.some((x) => x.id.includes('NO:3') && (x.id.startsWith('SD:parts') || x.id.startsWith('SD:op'))), 'unsichere Frage: keine Teile-/Operator-Übung');
eq(V.drillWords('SD:op:nenne:NO:1'), ['op:nenne'], 'Übung → Wort');
eq(V.drillWords('SD:parts:NO:1'), [], 'Teile-Übung → kein Wort');
ok(V.isDrill({ id: 'SD:x' }) && !V.isDrill({ id: 'N:abc' }), 'isDrill');
const esc = (s) => String(s).replace(/</g, '&lt;');
a = F.analyse('Nenne <b>drei</b> Dinge hinsichtlich X. (3 Punkte)');
ok(!V.markQuestion('Nenne <b>drei</b> Dinge hinsichtlich X. (3 Punkte)', a).includes('<b>drei'), 'Fragetext wird escaped');
ok(V.analysisHtml({ q: 'Nenne <img> X.', qtr: '<script>' }, F.analyse('Nenne <img> X.'), null, null).includes('&lt;script&gt;'), 'Übersetzung escaped');

// Notion-Feld „Frage TR“ (stilFields → qtr)
const { stilFields } = await imp('js/stil.js');
eq(stilFields({ qtr: '  Üç katmanı say.  ' }), { qtr: 'Üç katmanı say.' }, 'Frage TR übernommen');
eq(stilFields({ qtr: 42 }), {}, 'Frage TR: falscher Typ fällt weg');

console.log(`test_frage: ${pass} bestanden, ${fail} fehlgeschlagen`);
process.exit(fail ? 1 : 0);
