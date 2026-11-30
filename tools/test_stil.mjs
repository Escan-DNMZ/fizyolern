// Tests für den Fragestil (Direkt / Indirekt / Physio-Bezug): Lesen aus Notion, Prüfen, Vorrang im Test,
// „Konzept gefunden?“ (2 verschiedene Tage), Bericht. Aufruf: node tools/test_stil.mjs   (erfundene Testdaten)
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

let NOW = new Date(2026, 10, 30, 7, 30).getTime(); // Mo 30.11.2026
const RealDate = Date;
globalThis.Date = class extends RealDate {
  constructor(...a) { if (a.length) super(...a); else super(NOW); }
  static now() { return NOW; }
};
const hex = (k, i) => (k + String(i).padStart(15, '0')).slice(0, 16);
const mc = (h, lektion, i, extra = {}) => ({ h, fach: 'Physiologie', lektion, typ: 'MCQ', frage: `${lektion} Frage ${i}?`, antwort: `R${i}`, ablenker: [`A${i}`, `B${i}`, `C${i}`], erkl: '', kw: [], ...extra });
const off = (h, lektion, i, extra = {}) => ({ h, fach: 'Physiologie', lektion, typ: 'Offen', frage: `${lektion} offen ${i}?`, antwort: `Antwort ${i}`, ablenker: [], erkl: '', kw: [`Begriff${i}|Wort${i}`, 'zwei'], ...extra });
const IND = { stil: 'Indirekt' }, PHY = { stil: 'Physio-Bezug' };
const PRIVATE = {
  kind: 'fizyolern-private', version: 2, weeks: [],
  lessonRows: [
    // Lektion „Alt“: 6 direkte + 6 indirekte Multiple-Choice-Fragen
    ...[...Array(6)].map((_, i) => mc(hex('a', i), 'Alt', i)),
    ...[...Array(6)].map((_, i) => mc(hex('b', i), 'Alt', 10 + i, { ...IND, konzept: `Konzept ${i}` })),
    // Lektion „Neu“: dasselbe, noch nie beantwortet
    ...[...Array(6)].map((_, i) => mc(hex('c', i), 'Neu', i)),
    ...[...Array(6)].map((_, i) => mc(hex('d', i), 'Neu', 10 + i, IND)),
    // offene Fragen: direkt, indirekt (mit/ohne Konzept), Physio-Bezug
    off(hex('e', 0), 'Alt', 0),
    off(hex('e', 1), 'Alt', 1, { ...IND, konzept: 'Windkesseleffekt', physio: 'In der Physiotherapie bedeutet das: Belastung dosieren.' }),
    off(hex('e', 2), 'Alt', 2, IND),
    off(hex('e', 3), 'Alt', 3, PHY),
    // ungültige/fremde Werte
    mc(hex('f', 0), 'Alt', 30, { stil: '<b>irgendwas</b>', konzept: 42, physio: ['x'] }),
  ],
};
const mem = { 'fizyo.private': JSON.stringify(PRIVATE) };
globalThis.localStorage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } };

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const imp = (p) => import(pathToFileURL(path.join(root, p)));
const S = await imp('js/stil.js');
const V = await imp('js/stilview.js');
const store = await imp('js/store.js');
const N = await imp('js/notion.js');
const { cleanPrivate } = await imp('js/private.js');
const { cleanRow } = await imp('js/kurs.js');
const { rowToItem, LESSONS } = await imp('js/lessons.js');
const { ALL_LESSON_MCQ, buildQuiz, knownLessons } = await imp('js/quizgen.js');
const { buildReport } = await imp('js/report.js');

let fail = 0, n = 0;
const ok = (cond, msg) => { n++; if (!cond) { fail++; console.log('✗', msg); } };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ── Stil erkennen ──
ok(S.canonStil('Indirekt') === 'Indirekt' && S.canonStil(' indirect ') === 'Indirekt' && S.canonStil('Dolaylı') === 'Indirekt', 'Indirekt in drei Schreibweisen');
ok(S.canonStil('Physio-Bezug') === 'Physio-Bezug' && S.canonStil('physio link') === 'Physio-Bezug', 'Physio-Bezug');
ok(S.canonStil('') === '' && S.canonStil('Direkt') === '' && S.canonStil(null) === '' && S.canonStil('Quatsch') === '', 'leer/Direkt/unbekannt = direkt');
ok(JSON.stringify(S.stilFields({ stil: '', konzept: '', physio: '' })) === '{}', 'leere Felder → nichts (alte Zeilen bleiben gleich)');
ok(JSON.stringify(S.stilFields({ stil: '<b>x</b>', konzept: 42, physio: ['x'] })) === '{}', 'fremde Typen werden verworfen');
ok(S.stilFields({ konzept: 'x'.repeat(999) }).konzept.length === 200, 'Konzept wird gekürzt');

// ── Notion lesen ──
const P = (v) => ({ type: 'rich_text', rich_text: [{ plain_text: v }] });
const page = (id, o) => ({ id, properties: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, k === 'Frage' ? { type: 'title', title: [{ plain_text: v }] } : k === 'Stil' ? { type: 'select', select: v ? { name: v } : null } : P(v)])) });
const rows = await N.rowsFromPages([
  page('11111111111111111111111111111111', { Frage: 'Warum fließt das Blut in der Herzpause weiter?', Typ: 'Offen', Fach: 'Physiologie', Lektion: 'X', Antwort: 'A', 'Schlüsselbegriffe': 'Windkessel, Aorta', Stil: 'Indirekt', Konzept: 'Windkesseleffekt', 'Physio-Bezug': 'In der Physiotherapie …' }),
  page('22222222222222222222222222222222', { Frage: 'Was ist der Windkesseleffekt?', Typ: 'Offen', Fach: 'Physiologie', Lektion: 'X', Antwort: 'A', 'Schlüsselbegriffe': 'Aorta', Stil: null }),
  page('33333333333333333333333333333333', { Frage: 'Ohne Stil-Spalte?', Typ: 'Offen', Fach: 'Physiologie', Lektion: 'X', Antwort: 'A', 'Schlüsselbegriffe': 'Aorta' }),
]);
ok(rows[0].stil === 'Indirekt' && rows[0].konzept === 'Windkesseleffekt' && rows[0].physio === 'In der Physiotherapie …', 'Notion: Stil, Konzept, Physio-Bezug gelesen');
ok(!('stil' in rows[1]) && !('konzept' in rows[1]), 'Notion: Stil leer → direkt');
ok(!('stil' in rows[2]), 'Notion: Spalte fehlt → direkt (alte Datenbanken)');

// ── Prüfen beim Speichern/Import, Zeile → Frage ──
const clean = cleanPrivate(PRIVATE).lessonRows;
ok(clean.find((r) => r.h === hex('e', 1)).konzept === 'Windkesseleffekt' && clean.find((r) => r.h === hex('e', 3)).stil === 'Physio-Bezug', 'private.js behält gültige Felder');
ok(!('stil' in clean.find((r) => r.h === hex('f', 0))) && !('konzept' in clean.find((r) => r.h === hex('f', 0))), 'private.js verwirft ungültige Felder');
ok(!('stil' in clean.find((r) => r.h === hex('a', 0))), 'private.js: direkte Zeile unverändert');
ok(cleanRow(mc(hex('b', 0), 'Alt', 10, { stil: 'indirekt', konzept: 'K' })).stil === 'Indirekt', 'Kurspaket: Stil geprüft übernommen');
ok(!('stil' in cleanRow(mc(hex('a', 0), 'Alt', 0))), 'Kurspaket: ohne Stil unverändert');
const it = rowToItem(off(hex('e', 1), 'Alt', 1, { ...IND, konzept: 'Windkesseleffekt' }));
ok(it.stil === 'Indirekt' && it.konzept === 'Windkesseleffekt', 'offene Frage trägt Stil und Konzept');
ok(JSON.stringify(Object.keys(rowToItem(mc(hex('a', 0), 'Alt', 0))).sort()) === JSON.stringify(['id', 'o', 'q', 'x']), 'direkte MC-Frage sieht aus wie bisher');

// ── Konzeptname ──
ok(S.konzeptOf({ konzept: 'RAAS', kw: ['Renin'] }) === 'RAAS', 'Konzept aus dem Feld');
ok(S.konzeptOf({ kw: ['Muskelpumpe|Pumpe', 'Vene'] }) === 'Muskelpumpe', 'sonst erster Schlüsselbegriff');
ok(S.konzeptOf({ opts: ['x', 'Aldosteron'], ans: 1 }) === 'Aldosteron' && S.konzeptOf({ o: ['Aldosteron', 'x'] }) === 'Aldosteron', 'Multiple Choice: richtige Antwort');

// ── Anzeige: nur nach der Antwort, nur bei indirekt/Physio-Bezug ──
ok(V.revealHtml({ q: 'direkt', kw: ['x'] }, esc) === '', 'direkte Frage: kein Kasten');
const rev = V.revealHtml({ stil: 'Indirekt', konzept: 'Wind<kessel>', physio: 'Belastung dosieren' }, esc);
ok(rev.includes('Wind&lt;kessel&gt;') && rev.includes('Belastung dosieren'), 'Kasten zeigt Konzept (escaped) und Physio-Bezug');
// die Fragen selbst verraten das Konzept nicht: in keiner indirekten Testfrage steht der Konzeptname im Fragetext
const all = ALL_LESSON_MCQ();
ok(all.filter(S.isIndirect).length === 12 && all.filter(S.isIndirect).every((q) => !q.konzept || !q.q.includes(q.konzept)), 'indirekte Fragen: Konzept steht nicht im Fragetext');

// ── Vorrang im Test ──
ok(S.stilFactor({}, true) === 1 && S.stilFactor({}, false) === 1, 'direkte Frage: Gewicht unverändert');
ok(S.stilFactor(IND, true) > 1 && S.stilFactor(PHY, true) > 1 && S.stilFactor(IND, false) < 1, 'indirekt: nach erstem Treffer öfter, vorher seltener');
ok(S.appliedFirst([{ id: 1 }, { id: 2, ...IND }, { id: 3 }, { id: 4, ...PHY }]).map((q) => q.id).join('') === '2413', 'Prüfung/mündlich: indirekt und Physio-Bezug zuerst');
ok(knownLessons().size === 0, 'am Anfang ist keine Lektion bekannt');
const lesson = (name) => LESSONS.find((l) => l.title === name).id;
const count = (cat, runs = 60) => {
  let ind = 0, tot = 0;
  for (let k = 0; k < runs; k++) for (const q of buildQuiz(cat, 6)) { tot++; if (S.isIndirect(q)) ind++; }
  return ind / tot;
};
const neuBefore = count('Lektion: nix'); // unbekannte Kategorie darf nicht abstürzen
ok(Number.isNaN(neuBefore) || neuBefore >= 0, 'unbekannte Lektion: kein Absturz');
// „Ders: Physiologie“ vor jeder Antwort: neue Lektionen → überwiegend direkte Fragen
const share0 = count('Ders: Physiologie');
ok(share0 < 0.35, `neues Thema: zuerst direkte Fragen (Anteil indirekt ${share0.toFixed(2)})`);
// eine Frage der Lektion „Alt“ einmal richtig → deren indirekte Fragen kommen deutlich öfter
store.recordQuiz(all.find((q) => q.lesson === lesson('Alt') && !S.isIndirect(q)).id, true);
ok(knownLessons().has(lesson('Alt')) && !knownLessons().has(lesson('Neu')), 'Lektion gilt nach einer richtigen Antwort als bekannt');
let altInd = 0, altDir = 0, neuInd = 0, neuDir = 0;
for (let k = 0; k < 80; k++) for (const q of buildQuiz('Ders: Physiologie', 6)) {
  if (q.lesson === lesson('Alt')) { if (S.isIndirect(q)) altInd++; else altDir++; }
  else if (S.isIndirect(q)) neuInd++; else neuDir++;
}
ok(altInd > altDir * 1.5, `bekannte Lektion: indirekte Fragen überwiegen (${altInd} : ${altDir})`);
ok(neuDir > neuInd, `neue Lektion: direkte Fragen überwiegen (${neuDir} : ${neuInd})`);
ok(neuDir + neuInd > 0, 'neue Themen kommen weiter vor');
// Thementest vor der Prüfung: Schwerpunkt indirekt, auch wenn die Lektion noch neu ist
const shareExam = count('Lektion: ' + lesson('Neu'));
ok(shareExam > 0.6, `Thementest: Schwerpunkt indirekt (Anteil ${shareExam.toFixed(2)})`);

// ── „Konzept gefunden?“: zwei verschiedene Tage ──
const D = (k) => store.today(k);
let e = S.stepKonzept(undefined, true, D(0));
ok(e.h === 1 && e.m === 0 && !S.konzeptOpen(e), 'gleich gefunden: nichts offen');
e = S.stepKonzept(e, false, D(0));
ok(e.m === 1 && e.miss === D(0) && S.konzeptOpen(e), 'nicht gefunden: offen');
e = S.stepKonzept(e, true, D(0)); e = S.stepKonzept(e, true, D(0));
ok(S.konzeptOpen(e) && e.ok.length === 1, 'zweimal am selben Tag gefunden zählt als ein Tag');
e = S.stepKonzept(e, true, D(1));
ok(!S.konzeptOpen(e), 'an zwei verschiedenen Tagen gefunden: erledigt');
e = S.stepKonzept(e, false, D(2));
ok(S.konzeptOpen(e) && e.ok.length === 0, 'wieder nicht gefunden: beginnt neu');

// ── Speicher: aufzeichnen, Tageszähler, Sicherung laden ──
const qInd = all.find((q) => S.isIndirect(q) && q.konzept === 'Konzept 0');
const quizBefore = JSON.stringify(store.get().quiz);
store.recordKonzept(qInd.id, false);
store.recordKonzept('NO:' + hex('e', 1), false);
store.recordKonzept('NO:' + hex('e', 2), true);
ok(JSON.stringify(store.get().quiz) === quizBefore, 'Konzept-Wertung ändert die Fehlerlogik (quiz) nicht');
ok(store.day().kzN === 3 && store.day().kzH === 1, 'Tageszähler gefunden/gesamt');
ok(S.konzeptOpen(store.get().konzept[qInd.id]), 'nicht gefundenes Konzept ist offen');
const back = store.sanitize(JSON.parse(JSON.stringify(store.get())));
const norm = (o) => JSON.stringify(Object.entries(o).map(([k, v]) => [k, Object.entries(v).sort()]).sort()); // Reihenfolge der Felder egal
ok(norm(back.konzept) === norm(store.get().konzept), 'Sicherung: Konzept-Stand bleibt erhalten');
ok(back.days[D(0)].kzN === 3, 'Sicherung: Tageszähler bleibt erhalten');
const old = store.sanitize({ quiz: { x: { r: 1, w: 0 } }, open: { y: { score: 1 } } });
ok(JSON.stringify(old.konzept) === '{}' && old.quiz.x.r === 1 && old.open.y.score === 1, 'alter Stand ohne „konzept“ lädt unverändert');
const bad = store.sanitize({ konzept: { a: { h: 'x', m: -3, miss: 'gestern', ok: ['<script>', '2026-11-01'] }, b: 'kaputt', __proto__: { h: 1 } } });
ok(bad.konzept.a.h === 0 && !('miss' in bad.konzept.a) && !('b' in bad.konzept), 'kaputte Einträge werden bereinigt');

// ── Bericht ──
const st = S.konzeptStats(store.get().konzept, store.get().days, [...Array(7)].map((_, i) => D(-i)), (id) => all.find((q) => q.id === id) || (id === 'NO:' + hex('e', 1) ? { konzept: 'Windkesseleffekt' } : id === 'NO:' + hex('e', 2) ? { kw: ['Begriff2'] } : null));
ok(st.n === 3 && st.h === 1 && st.pct === 33 && st.n7 === 3 && st.pct7 === 33 && st.open === 2, 'Zahlen gesamt und letzte 7 Tage');
ok(st.top.map((x) => x.name).sort().join() === 'Konzept 0,Windkesseleffekt', 'am häufigsten verpasste Konzepte');
ok(S.konzeptStats({}, {}, [D(0)], () => null).pct === null, 'ohne Daten: keine Quote');
const rep = buildReport({ details: true });
ok(rep.includes('🎯') && rep.includes('Windkesseleffekt') && rep.includes('1/3'), 'Bericht (mit Details) enthält Quote und Konzeptnamen');
const repShort = buildReport();
ok(repShort.includes('1/3') && !repShort.includes('Windkesseleffekt'), 'Bericht ohne Details: Quote ja, Konzeptnamen nein');
NOW += 9 * 86400000; // 9 Tage später: Gesamtzahl bleibt, letzte 7 Tage leer
const st2 = S.konzeptStats(store.get().konzept, store.get().days, [...Array(7)].map((_, i) => store.today(-i)), () => null);
ok(st2.n === 3 && st2.n7 === 0 && st2.pct7 === null, 'Gesamt getrennt von den letzten 7 Tagen');

console.log(fail ? `\n${fail} von ${n} FEHLER` : `\nAlle ${n} Tests bestanden`);
process.exit(fail ? 1 : 0);
